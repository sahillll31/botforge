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


def _slugify(name: str) -> str:
    import re

    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


if __name__ == "__main__":
    app()
