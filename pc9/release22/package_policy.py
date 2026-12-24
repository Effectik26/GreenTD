"""Player ZIP policy. Keep all code/assets/licenses needed by the game.
Only explicit development material stays in the source repository."""
APP_FOLDER = 'VOIDWARD-TD'
EXE_NAME = 'VOIDWARD-TD.exe'
def keep_app_file(rel):
    return not (rel.parts[0] in {'art-source','node_modules','__pycache__'}
                or rel.name.endswith(('-test.mjs','-fixture.mjs','.py','.pyc','.blend'))
                or rel.as_posix() in {'run-match.mjs','balance.mjs'})
