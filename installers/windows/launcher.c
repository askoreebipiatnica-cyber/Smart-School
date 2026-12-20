#ifndef UNICODE
#define UNICODE
#endif
#ifndef _UNICODE
#define _UNICODE
#endif
#define WIN32_LEAN_AND_MEAN

#include <windows.h>
#include <shellapi.h>
#include <shlwapi.h>
#include <wchar.h>

static BOOL file_exists(const wchar_t *path) {
    DWORD attrs = GetFileAttributesW(path);
    return (attrs != INVALID_FILE_ATTRIBUTES) && !(attrs & FILE_ATTRIBUTE_DIRECTORY);
}

static BOOL try_launch_browser_app(const wchar_t *envTemplate, const wchar_t *fileUrl) {
    wchar_t browserPath[MAX_PATH * 2];
    DWORD len = ExpandEnvironmentStringsW(envTemplate, browserPath, (DWORD)(sizeof(browserPath) / sizeof(browserPath[0])));
    if (len == 0 || len >= (sizeof(browserPath) / sizeof(browserPath[0]))) {
        return FALSE;
    }
    if (!file_exists(browserPath)) {
        return FALSE;
    }

    wchar_t cmdLine[4096];
    int written = _snwprintf(cmdLine, (sizeof(cmdLine) / sizeof(cmdLine[0])) - 1, L"\"%ls\" --app=\"%ls\"", browserPath, fileUrl);
    if (written <= 0) {
        return FALSE;
    }
    cmdLine[(sizeof(cmdLine) / sizeof(cmdLine[0])) - 1] = L'\0';

    STARTUPINFOW si;
    PROCESS_INFORMATION pi;
    ZeroMemory(&si, sizeof(si));
    ZeroMemory(&pi, sizeof(pi));
    si.cb = sizeof(si);

    if (CreateProcessW(browserPath, cmdLine, NULL, NULL, FALSE, 0, NULL, NULL, &si, &pi)) {
        CloseHandle(pi.hProcess);
        CloseHandle(pi.hThread);
        return TRUE;
    }
    return FALSE;
}

int WINAPI wWinMain(HINSTANCE hInstance, HINSTANCE hPrevInstance, PWSTR lpCmdLine, int nCmdShow) {
    (void)hInstance;
    (void)hPrevInstance;
    (void)lpCmdLine;
    (void)nCmdShow;

    wchar_t exePath[MAX_PATH * 2];
    DWORD pathLen = GetModuleFileNameW(NULL, exePath, (DWORD)(sizeof(exePath) / sizeof(exePath[0])));
    if (pathLen == 0 || pathLen >= (sizeof(exePath) / sizeof(exePath[0]))) {
        MessageBoxW(
            NULL,
            L"Не удалось определить папку запуска приложения «Умная школа».",
            L"Умная школа",
            MB_OK | MB_ICONERROR
        );
        return 1;
    }

    wchar_t *lastSlash = wcsrchr(exePath, L'\\');
    if (lastSlash) {
        *lastSlash = L'\0';
    }

    wchar_t htmlPath[MAX_PATH * 2];
    _snwprintf(htmlPath, (sizeof(htmlPath) / sizeof(htmlPath[0])) - 1, L"%ls\\app\\umnaya-shkola.html", exePath);
    htmlPath[(sizeof(htmlPath) / sizeof(htmlPath[0])) - 1] = L'\0';

    if (!file_exists(htmlPath)) {
        _snwprintf(htmlPath, (sizeof(htmlPath) / sizeof(htmlPath[0])) - 1, L"%ls\\umnaya-shkola.html", exePath);
        htmlPath[(sizeof(htmlPath) / sizeof(htmlPath[0])) - 1] = L'\0';
    }

    if (!file_exists(htmlPath)) {
        MessageBoxW(
            NULL,
            L"Не найден файл app\\umnaya-shkola.html.\n\nСначала полностью распакуйте архив UmnayaShkola-Windows.zip в любую папку, а затем запустите «Умная школа».",
            L"Умная школа",
            MB_OK | MB_ICONWARNING
        );
        return 1;
    }

    wchar_t fileUrl[2048];
    DWORD urlLen = (DWORD)(sizeof(fileUrl) / sizeof(fileUrl[0]));
    if (FAILED(UrlCreateFromPathW(htmlPath, fileUrl, &urlLen, 0))) {
        _snwprintf(fileUrl, (sizeof(fileUrl) / sizeof(fileUrl[0])) - 1, L"file:///%ls", htmlPath);
        fileUrl[(sizeof(fileUrl) / sizeof(fileUrl[0])) - 1] = L'\0';
        for (wchar_t *p = fileUrl; *p; ++p) {
            if (*p == L'\\') *p = L'/';
        }
    }

    static const wchar_t *const kBrowserCandidates[] = {
        L"%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe",
        L"%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe",
        L"%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe",
        L"%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe",
        L"%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe",
        L"%LocalAppData%\\Yandex\\YandexBrowser\\Application\\browser.exe"
    };

    for (size_t i = 0; i < sizeof(kBrowserCandidates) / sizeof(kBrowserCandidates[0]); ++i) {
        if (try_launch_browser_app(kBrowserCandidates[i], fileUrl)) {
            return 0;
        }
    }

    HINSTANCE res = ShellExecuteW(NULL, L"open", htmlPath, NULL, exePath, SW_SHOWNORMAL);
    if ((INT_PTR)res <= 32) {
        MessageBoxW(
            NULL,
            L"Не удалось открыть браузер автоматически. Откройте файл app\\umnaya-shkola.html вручную.",
            L"Умная школа",
            MB_OK | MB_ICONERROR
        );
        return 1;
    }

    return 0;
}
