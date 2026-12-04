def show(result):
    """Печатает result в виде, который проверяет сайт: таблицу — как CSV, число — как есть."""
    if isinstance(result, dict):
        result = pd.DataFrame(list(result.items()), columns=["key", "value"])
    elif isinstance(result, (list, tuple)):
        rows = list(result)
        result = pd.DataFrame(rows) if rows and isinstance(rows[0], dict) else pd.DataFrame({"value": rows})
    if isinstance(result, pd.Series):
        result = result.to_frame()
    if isinstance(result, pd.DataFrame):
        named = any(n is not None for n in result.index.names)
        result = result.reset_index(drop=not named)
        print(result.to_csv(index=False, lineterminator="\n"), end="")
    else:
        print(result)
