def show(result):
    """Печатает result в виде, который проверяет сайт: таблицу — как CSV, число — как есть."""
    if isinstance(result, pd.Series):
        result = result.to_frame()
    if isinstance(result, pd.DataFrame):
        named = any(n is not None for n in result.index.names)
        result = result.reset_index(drop=not named)
        print(result.to_csv(index=False, lineterminator="\n"), end="")
    else:
        print(result)
