import typer

from botforge import __version__

app = typer.Typer(help="BotForge: build, test, and deploy chatbots with an agent pipeline.")


@app.callback()
def _root() -> None:
    """BotForge: build, test, and deploy chatbots with an agent pipeline."""


@app.command()
def version() -> None:
    """Print the BotForge version."""
    typer.echo(f"botforge {__version__}")


@app.command()
def create(
    name: str = typer.Option(..., help="Display name of the business/bot."),
    source: list[str] = typer.Option(..., "--source", help="File path or URL (repeatable)."),
    kind: list[str] = typer.Option([], "--kind", help="One kind per source: menu | faq | prose."),
    bot_id: str = typer.Option(None, help="Stable id (defaults to a slug of --name)."),
    no_embed: bool = typer.Option(False, help="Skip vector indexing (no API key needed)."),
) -> None:
    """Ingest sources and build the knowledge base for a new bot."""
    from rich.console import Console
    from rich.table import Table

    from botforge.ingest.ingest import ingest_sources
    from botforge.storage import BotStore

    console = Console()
    if kind and len(kind) != len(source):
        console.print("[red]Provide one --kind per --source (or none to default to prose).[/red]")
        raise typer.Exit(1)
    kinds = kind or ["prose"] * len(source)
    resolved_id = bot_id or _slugify(name)

    store = BotStore()
    if store.exists(resolved_id):
        console.print(f"[red]Bot '{resolved_id}' already exists. Pick another --id.[/red]")
        raise typer.Exit(1)

    llm = None
    if not no_embed:
        from botforge.llm.base import get_llm

        llm = get_llm()

    with console.status(f"Ingesting {len(source)} source(s) into '{resolved_id}'..."):
        chunks = ingest_sources(resolved_id, list(zip(source, kinds)), store, llm=llm)

    table = Table(title=f"Knowledge base: {name} (id={resolved_id})")
    table.add_column("kind")
    table.add_column("chunks")
    table.add_column("example")
    by_kind: dict[str, int] = {}
    for chunk in chunks:
        by_kind[chunk.metadata.get("kind", "?")] = by_kind.get(chunk.metadata.get("kind", "?"), 0) + 1
    for chunk_kind, count in by_kind.items():
        example = next(c.text[:60] for c in chunks if c.metadata.get("kind") == chunk_kind)
        table.add_row(chunk_kind, str(count), example.replace("\n", " "))
    console.print(table)
    console.print(f"[green]Saved {len(chunks)} chunks to data/{resolved_id}/[/green]")


@app.command()
def chat(
    bot_id: str = typer.Argument(..., help="Bot id to chat with."),
    show_citations: bool = typer.Option(True, "--citations/--no-citations"),
) -> None:
    """Chat with a bot in the terminal (type 'exit' to quit)."""
    from rich.console import Console

    from botforge.bot.runtime import ChatBot
    from botforge.llm.schemas import Message
    from botforge.storage import BotStore

    console = Console()
    store = BotStore()
    if not store.exists(bot_id):
        console.print(f"[red]No bot '{bot_id}'. Run 'botforge create' first.[/red]")
        raise typer.Exit(1)
    bot = ChatBot(bot_id, store=store)
    console.print(f"[bold green]{bot.name}[/bold green] is online. Type 'exit' to quit.\n")
    history: list[Message] = []
    while True:
        try:
            user_input = console.input("[bold cyan]you >[/bold cyan] ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if not user_input:
            continue
        if user_input.lower() in {"exit", "quit"}:
            break
        reply = bot.reply(user_input, history=history)
        console.print(f"[bold green]{bot.name} >[/bold green] {reply.text}")
        if show_citations and reply.citations:
            console.print(
                "  [dim]sources: " + ", ".join(c["id"] for c in reply.citations[:3]) + "[/dim]"
            )
        history.extend(
            [Message(role="user", content=user_input), Message(role="assistant", content=reply.text)]
        )
        history[:] = history[-12:]
    console.print("\n[dim]bye![/dim]")


@app.command()
def build(
    bot_id: str = typer.Argument(..., help="Bot id whose knowledge base to build from."),
) -> None:
    """Run the agent pipeline (designer + builder) to generate bot.json."""
    from rich.console import Console
    from rich.panel import Panel

    from botforge.llm.base import get_llm
    from botforge.pipeline.graph import make_graph
    from botforge.storage import BotStore

    console = Console()
    store = BotStore()
    if not store.exists(bot_id):
        console.print(f"[red]No bot '{bot_id}'. Run 'botforge create' first.[/red]")
        raise typer.Exit(1)
    llm = get_llm()
    chunks = store.load_chunks(bot_id)
    console.print(f"Designing, building, and self-testing '{bot_id}' from {len(chunks)} chunks...\n")
    graph = make_graph(store, llm)
    result = graph.invoke({"bot_id": bot_id, "chunks": chunks, "revision": 0})
    bot = result["bot"]
    report = result["report"]
    store.save_bot(bot_id, bot)
    store.save_report(bot_id, report)
    spec = result["spec"]
    console.print(f"[green]Business:[/green] {bot['business_name']} ({bot['business_type']})")
    console.print(f"[green]Intents:[/green] {', '.join(bot['intents'])}")
    console.print(f"[green]System prompt version:[/green] v{bot['system_prompt_version']}")
    _print_report(console, report, store, bot_id)


@app.command()
def report(
    bot_id: str = typer.Argument(..., help="Bot id whose latest test report to show."),
) -> None:
    """Show the latest self-test report for a bot."""
    from rich.console import Console
    from rich.table import Table

    from botforge.storage import BotStore

    console = Console()
    store = BotStore()
    if not store.exists(bot_id):
        console.print(f"[red]No bot '{bot_id}'.[/red]")
        raise typer.Exit(1)
    _print_report(console, store.load_report(bot_id), store, bot_id, show_answers=False)


def _print_report(console, report: dict, store, bot_id: str, show_answers: bool = True) -> None:
    from rich.table import Table

    status = "[green]ALL GATES PASSED[/green]" if all(report["gates"].values()) else "[red]GATES FAILED[/red]"
    console.print(
        f"\n[bold]Test report[/bold] (revision {report['revision']}): {report['passed']}/{report['total']} passed - {status}"
    )
    table = Table(title="Gates")
    table.add_column("gate")
    table.add_column("status")
    for gate, ok in report["gates"].items():
        table.add_row(gate, "[green]pass[/green]" if ok else "[red]fail[/red]")
    console.print(table)
    if report.get("diagnoses"):
        console.print("[red]Failures:[/red]")
        for d in report["diagnoses"]:
            console.print(f"  - {d}")
    if show_answers:
        for r in report["results"]:
            mark = "[green]PASS[/green]" if r["passed"] else "[red]FAIL[/red]"
            console.print(f"  {mark} [{r['category']}] {r['question']}")
            console.print(f"      -> {r['answer'][:120]}" + (f" [dim]({r['reason']})[/dim]" if r["reason"] else ""))
    console.print(f"[dim]report saved: data/{bot_id}/test_report.json[/dim]")


def _slugify(name: str) -> str:
    import re

    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


if __name__ == "__main__":
    app()
