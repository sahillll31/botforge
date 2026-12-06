"""Run just the tester against a bot and print the full report."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from botforge.bot.runtime import ChatBot  # noqa: E402
from botforge.llm.base import get_llm  # noqa: E402
from botforge.pipeline.nodes.tester import test_bot  # noqa: E402
from botforge.storage import BotStore  # noqa: E402


def main() -> None:
    bot_id = sys.argv[1] if len(sys.argv) > 1 else "pizza-corner"
    store = BotStore()
    bot = store.load_bot(bot_id)
    llm = get_llm()
    chatbot = ChatBot(bot_id, store=store, llm=llm)
    report = test_bot(bot, chatbot, llm)
    print(f"\npassed {report.passed}/{report.total}  gates={report.gates}\n")
    for r in report.results:
        mark = "PASS" if r.passed else "FAIL"
        print(f"[{mark}] ({r.category}) {r.question}")
        print(f"   answer: {r.answer[:160]}")
        if not r.passed:
            print(f"   reason: {r.reason}")
    store.save_report(bot_id, report.model_dump())


if __name__ == "__main__":
    main()
