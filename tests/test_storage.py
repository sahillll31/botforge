from botforge.storage import BotStore


def test_store_roundtrip(tmp_path):
    store = BotStore(root=tmp_path)
    bot_id = "test-bot"
    assert not store.exists(bot_id)
    store.create(bot_id)
    assert store.exists(bot_id)

    chunks = [{"id": "faq-0000", "text": "Q: hi\nA: hello", "metadata": {"kind": "faq"}}]
    store.save_chunks(bot_id, chunks)
    assert store.load_chunks(bot_id) == chunks

    store.save_bot(bot_id, {"name": "Test", "system_prompt": "You are a test bot."})
    assert store.load_bot(bot_id)["name"] == "Test"

    store.save_report(bot_id, {"passed": True})
    assert store.load_report(bot_id)["passed"] is True

    store.append_trace(bot_id, "designer", {"golden_questions": 5})
    traces = list((store.dir(bot_id) / "trace").glob("*.json"))
    assert len(traces) == 1


def test_list_bots(tmp_path):
    store = BotStore(root=tmp_path)
    store.create("alpha")
    store.create("beta")
    assert store.list_bots() == ["alpha", "beta"]
