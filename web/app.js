const bookList = document.querySelector("#book-list");
const bookSearch = document.querySelector("#book-search");
const chapterSelect = document.querySelector("#chapter-select");
const verseList = document.querySelector("#verse-list");
const previousButton = document.querySelector("#previous-chapter");
const nextButton = document.querySelector("#next-chapter");
const libraryToggle = document.querySelector("#toggle-library");
const themeToggle = document.querySelector("#toggle-theme");
const highlightsToggle = document.querySelector("#toggle-highlights");
const layout = document.querySelector(".layout");
const themeColor = document.querySelector('meta[name="theme-color"]');
const bibleData = window.ACF_DATA;
const VERSION_STORAGE_KEY = "bible-version";
const versionSelect = document.querySelector("#version-select");
const versionName = document.querySelector("#version-name");
const parallelHeadings = document.querySelector("#parallel-headings");
const parallelModeControl = document.querySelector("#parallel-mode-control");
const parallelModeSelect = document.querySelector("#parallel-mode-select");
const portugueseHeading = document.querySelector("#portuguese-heading");
let activeVersion = "ACF";
const PARALLEL_MODE_STORAGE_KEY = "bkj-display-mode";
let parallelMode = localStorage.getItem(PARALLEL_MODE_STORAGE_KEY) === "pt" ? "pt" : "parallel";
const bkjBookLoads = new Map();
const englishBookLoads = new Map();

function loadBkjBook(bookNumber) {
  if (window.BKJ_DATA?.[bookNumber]) return Promise.resolve(window.BKJ_DATA[bookNumber]);
  if (bkjBookLoads.has(bookNumber)) return bkjBookLoads.get(bookNumber);

  const load = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `./bkj-data/${String(bookNumber).padStart(2, "0")}.js`;
    script.onload = () => window.BKJ_DATA?.[bookNumber]
      ? resolve(window.BKJ_DATA[bookNumber])
      : reject(new Error("Os dados deste livro BKJ estão incompletos."));
    script.onerror = () => reject(new Error("Não foi possível abrir os dados locais da BKJ."));
    document.head.append(script);
  });
  bkjBookLoads.set(bookNumber, load);
  return load;
}

function loadEnglishBook(bookNumber) {
  if (window.BKJ_EN_DATA?.[bookNumber]) {
    return Promise.resolve(window.BKJ_EN_DATA[bookNumber]);
  }
  if (englishBookLoads.has(bookNumber)) return englishBookLoads.get(bookNumber);
  const load = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `./bkj-en-data/${String(bookNumber).padStart(2, "0")}.js`;
    script.onload = () => window.BKJ_EN_DATA?.[bookNumber]
      ? resolve(window.BKJ_EN_DATA[bookNumber])
      : reject(new Error("Os dados ingleses deste livro estão incompletos."));
    script.onerror = () => reject(new Error("Não foi possível abrir os dados ingleses locais."));
    document.head.append(script);
  });
  englishBookLoads.set(bookNumber, load);
  load.catch(() => englishBookLoads.delete(bookNumber));
  return load;
}

const LIBRARY_STORAGE_KEY = "acf-library-hidden";
const THEME_STORAGE_KEY = "acf-theme";
const COMPLETED_BOOKS_STORAGE_KEY = "acf-completed-books";
const HIGHLIGHTS_STORAGE_KEY = "acf-important-verses";
const READING_POSITION_STORAGE_KEY = "acf-reading-position";
const THEMES = ["light", "yellow", "dark"];
const THEME_NAMES = { light: "claro", yellow: "amarelado", dark: "escuro" };
const IMPORTANT_VERSES = new Set([
  "28:1:1", "28:1:27", "28:12:2", "28:12:3", "28:15:6", "28:50:20",
  "29:3:14", "29:14:14", "29:20:3", "29:20:12", "29:20:13", "29:20:14",
  "29:20:15", "29:20:16", "29:20:17", "29:34:6",
  "32:6:4", "32:6:5", "32:31:6", "33:1:8", "33:1:9",
  "46:1:1", "46:1:2", "46:1:3", "46:19:1", "46:23:1", "46:23:2",
  "46:23:3", "46:23:4", "46:23:5", "46:23:6", "46:27:1", "46:34:8",
  "46:37:4", "46:46:1", "46:46:10", "46:51:10", "46:91:1", "46:91:2",
  "46:103:1", "46:103:2", "46:103:3", "46:103:4", "46:103:5", "46:119:105",
  "46:121:1", "46:121:2", "46:139:14", "46:150:6",
  "47:3:5", "47:3:6", "47:4:23", "47:16:3", "47:18:10", "47:22:6",
  "48:3:1", "48:12:13", "50:9:6", "50:26:3", "50:40:31", "50:41:10",
  "50:43:2", "50:53:5", "50:53:6", "50:55:8", "50:55:9",
  "51:29:11", "51:33:3", "60:6:8",
  "1:5:3", "1:5:14", "1:5:16", "1:6:9", "1:6:10", "1:6:11", "1:6:12",
  "1:6:13", "1:6:33", "1:6:34", "1:7:7", "1:7:8", "1:11:28", "1:11:29",
  "1:11:30", "1:22:37", "1:22:38", "1:22:39", "1:28:19", "1:28:20",
  "3:6:31",
  "4:1:1", "4:3:16", "4:3:17", "4:8:12", "4:8:32", "4:10:10", "4:11:25",
  "4:13:34", "4:13:35", "4:14:6", "4:14:27", "4:15:5", "4:15:13", "4:16:33",
  "5:1:8", "5:2:38", "5:4:12", "5:16:31",
  "6:3:23", "6:5:8", "6:6:23", "6:8:1", "6:8:28", "6:8:38", "6:8:39",
  "6:10:9", "6:10:13", "6:12:1", "6:12:2",
  "7:10:13", "7:13:4", "7:13:5", "7:13:6", "7:13:7", "7:13:13",
  "8:5:17", "8:12:9", "9:2:20", "9:5:22", "9:5:23",
  "10:2:8", "10:2:9", "10:2:10", "10:4:32", "10:6:10",
  "11:4:6", "11:4:7", "11:4:13", "11:4:19",
  "19:4:12", "19:11:1", "19:12:1", "19:12:2", "19:13:5", "19:13:6",
  "20:1:5", "20:1:22", "20:4:7", "20:5:16",
  "21:5:7", "23:1:9", "23:4:7", "23:4:8",
  "27:3:20", "27:21:4", "27:22:13",
  "1:5:15", "1:6:25", "1:6:26", "1:6:27", "1:22:40",
  "2:10:45",
  "3:15:4", "3:15:5", "3:15:6", "3:15:7", "3:19:10",
  "4:1:14", "4:4:24", "4:11:26", "4:14:1", "4:14:2", "4:14:3",
  "6:8:31", "6:8:32", "6:8:35", "6:8:37", "6:10:10",
  "10:6:11",
  "11:4:8", "11:4:20",
  "12:3:23", "12:3:24",
  "13:5:16", "13:5:17", "13:5:18",
  "16:1:7", "19:11:6",
  "28:1:3", "28:22:14", "29:15:2",
  "32:31:7", "32:31:8", "33:24:15", "41:7:14", "45:19:25",
  "46:16:11", "46:30:5", "46:37:5", "46:42:1", "46:51:17",
  "46:56:3", "46:56:4", "46:84:11", "46:90:12", "46:100:3",
  "46:118:24", "46:127:3", "46:139:23", "46:139:24", "46:145:18",
  "47:27:17", "47:31:10",
  "50:53:4", "50:58:11", "50:61:1",
  "51:17:7", "51:17:8", "51:31:3",
  "52:3:22", "52:3:23", "53:36:26",
  "54:3:17", "54:3:18", "54:6:10", "55:6:3",
  "62:3:17", "62:3:18", "62:3:19", "63:3:17",
]);

let books = [];
let completedBookIds = new Set(
  JSON.parse(localStorage.getItem(COMPLETED_BOOKS_STORAGE_KEY) || "[]")
);
let activeTestament = "at";
let currentBookId = null;
let currentChapter = 1;
let highlightsEnabled = localStorage.getItem(HIGHLIGHTS_STORAGE_KEY) === "true";
let chapterRequestId = 0;

const testamentNames = { at: "Antigo Testamento", nt: "Novo Testamento" };
const testamentShortNames = { at: "ANTIGO TESTAMENTO", nt: "NOVO TESTAMENTO" };

function setLibraryHidden(hidden) {
  layout.classList.toggle("library-hidden", hidden);
  libraryToggle.textContent = hidden ? "Mostrar menu" : "Ocultar menu";
  libraryToggle.setAttribute("aria-expanded", String(!hidden));
  localStorage.setItem(LIBRARY_STORAGE_KEY, String(hidden));
}

function setTheme(theme) {
  const nextTheme = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = `Tema ${THEME_NAMES[nextTheme]}`;
  themeToggle.setAttribute("aria-label", `Mudar tema (atual: ${THEME_NAMES[theme]})`);
  themeColor.content = {
    light: "#f5f4ef",
    yellow: "#f1e4c4",
    dark: "#171c19",
  }[theme];
  localStorage.setItem(THEME_STORAGE_KEY, theme);
}

function currentBook() {
  return books.find((book) => book.id === currentBookId);
}

function setActiveTestament(testament) {
  activeTestament = testament;
  document.querySelectorAll(".testament-tab").forEach((tab) => {
    const selected = tab.dataset.testament === testament;
    tab.classList.toggle("is-active", selected);
    tab.setAttribute("aria-selected", String(selected));
  });
}

function saveReadingPosition() {
  localStorage.setItem(
    READING_POSITION_STORAGE_KEY,
    `${currentBookId}:${currentChapter}`
  );
}

function renderBooks() {
  const query = bookSearch.value.trim().toLocaleLowerCase("pt-BR");
  const visibleBooks = books.filter((book) =>
    book.testament === activeTestament &&
    book.name.toLocaleLowerCase("pt-BR").includes(query)
  );

  bookList.setAttribute(
    "aria-label",
    `Livros do ${testamentNames[activeTestament]}`
  );
  bookList.replaceChildren();

  if (visibleBooks.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-search";
    empty.textContent = "Nenhum livro encontrado.";
    bookList.append(empty);
    return;
  }

  for (const book of visibleBooks) {
    const row = document.createElement("div");
    const isCompleted = completedBookIds.has(book.id);
    row.className = `book-option${book.id === currentBookId ? " is-selected" : ""}${isCompleted ? " is-completed" : ""}`;

    const selectButton = document.createElement("button");
    selectButton.type = "button";
    selectButton.className = "book-option-link";
    selectButton.textContent = book.name;
    selectButton.setAttribute("aria-current", book.id === currentBookId ? "page" : "false");
    selectButton.addEventListener("click", () => selectBook(book.id));

    const chapterCount = document.createElement("span");
    chapterCount.className = "book-chapters";
    chapterCount.textContent = `${book.chapters.length} cap.`;
    selectButton.append(chapterCount);

    const completionLabel = document.createElement("label");
    completionLabel.className = "book-completion";
    completionLabel.title = `Marcar ${book.name} como concluído`;
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = isCompleted;
    checkbox.setAttribute("aria-label", `Marcar ${book.name} como concluído`);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        completedBookIds.add(book.id);
      } else {
        completedBookIds.delete(book.id);
      }
      const action = checkbox.checked ? "Desmarcar" : "Marcar";
      completionLabel.title = `${action} ${book.name} como concluído`;
      checkbox.setAttribute("aria-label", `${action} ${book.name} como concluído`);
      localStorage.setItem(
        COMPLETED_BOOKS_STORAGE_KEY,
        JSON.stringify([...completedBookIds])
      );
      row.classList.toggle("is-completed", checkbox.checked);
      updateCompletedBookCount();
    });
    completionLabel.append(checkbox);
    row.append(selectButton, completionLabel);
    bookList.append(row);
  }
}

function updateCompletedBookCount() {
  document.querySelector("#book-count").textContent =
    `${books.length} livros · ${completedBookIds.size} concluídos`;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function renderChapterOptions() {
  const book = currentBook();
  chapterSelect.replaceChildren();
  for (const chapter of book.chapters) {
    const option = document.createElement("option");
    option.value = String(chapter);
    option.textContent = `Capítulo ${chapter}`;
    option.selected = chapter === currentChapter;
    chapterSelect.append(option);
  }
}

function renderNavigation() {
  const bookIndex = books.findIndex((book) => book.id === currentBookId);
  const chapters = currentBook().chapters;
  const chapterIndex = chapters.indexOf(currentChapter);
  const previous = chapterIndex > 0
    ? { book: currentBook(), chapter: chapters[chapterIndex - 1] }
    : bookIndex > 0
      ? { book: books[bookIndex - 1], chapter: books[bookIndex - 1].chapters.at(-1) }
      : null;
  const next = chapterIndex < chapters.length - 1
    ? { book: currentBook(), chapter: chapters[chapterIndex + 1] }
    : bookIndex < books.length - 1
      ? { book: books[bookIndex + 1], chapter: books[bookIndex + 1].chapters[0] }
      : null;

  previousButton.disabled = !previous;
  nextButton.disabled = !next;
  document.querySelector("#previous-label").textContent = previous
    ? `${previous.book.name} ${previous.chapter}`
    : "Início da leitura";
  document.querySelector("#next-label").textContent = next
    ? `${next.book.name} ${next.chapter}`
    : "Fim da leitura";
  document.querySelector("#navigation-position").textContent =
    `${currentBook().name} ${currentChapter}`.toLocaleUpperCase("pt-BR");

  previousButton.onclick = () => previous && navigateTo(previous.book, previous.chapter);
  nextButton.onclick = () => next && navigateTo(next.book, next.chapter);
}

function setLoading() {
  verseList.innerHTML = '<div class="loading-state"><span class="loader"></span> Abrindo capítulo...</div>';
}

async function loadChapter() {
  const requestId = ++chapterRequestId;
  const requestedVersion = activeVersion;
  const requestedBookId = currentBookId;
  const requestedChapter = currentChapter;
  const book = currentBook();
  parallelModeControl.hidden = false;
  parallelHeadings.hidden = true;
  document.querySelector("#current-testament").textContent = testamentNames[book.testament];
  document.querySelector("#chapter-kicker").textContent =
    `${testamentShortNames[book.testament]} · CAPÍTULO ${currentChapter}`;
  document.querySelector("#chapter-title").textContent = book.name;
  document.querySelector("#chapter-subtitle").textContent = activeVersion === "ACF"
    ? "Almeida Corrigida Fiel"
    : "Bíblia King James Fiel 1611 · português";
  document.querySelector("#verse-count").textContent = "Carregando versículos";
  document.querySelector("#chapter-progress").textContent =
    `${book.chapters.indexOf(currentChapter) + 1} de ${book.chapters.length}`;
  document.querySelector("#progress-indicator").style.width =
    `${((book.chapters.indexOf(currentChapter) + 1) / book.chapters.length) * 100}%`;
  setLoading();

  try {
    let verses;
    if (activeVersion === "ACF") {
      const data = bibleData.chapters[
        `${book.testament}_book-${book.id}_chapter-${currentChapter}`
      ];
      verses = data?.verses;
    } else {
      const sourceBook = book.id <= 27 ? book.id + 39 : book.id - 27;
      const chapters = await loadBkjBook(sourceBook);
      const chapterVerses = chapters[currentChapter];
      verses = chapterVerses?.map((text, index) => ({ [index + 1]: text }));
    }
    let englishVerses;
    let englishError;
    if (parallelMode === "parallel") {
      const sourceBook = book.id <= 27 ? book.id + 39 : book.id - 27;
      try {
        const englishChapters = await loadEnglishBook(sourceBook);
        englishVerses = englishChapters[currentChapter];
        if (!englishVerses) throw new Error("Capítulo inglês não encontrado.");
      } catch {
        englishError = "Os dados ingleses deste capítulo não carregaram.";
      }
    }
    if (requestId !== chapterRequestId || requestedVersion !== activeVersion ||
        requestedBookId !== currentBookId || requestedChapter !== currentChapter) return;
    if (!verses) throw new Error("Este capítulo não foi encontrado nos dados da versão selecionada.");
    portugueseHeading.textContent = activeVersion === "ACF" ? "Português · ACF" : "Português · BKJ";
    renderVerses(verses, englishVerses, englishError);
    document.querySelector("#verse-count").textContent =
      `${verses.length} ${verses.length === 1 ? "versículo" : "versículos"}`;
    document.title = `${book.name} ${currentChapter} — Leitor ${activeVersion}`;
  } catch (error) {
    if (requestId !== chapterRequestId) return;
    verseList.innerHTML = "";
    const message = document.createElement("p");
    message.className = "empty-search";
    message.textContent = error.message;
    verseList.append(message);
    document.querySelector("#verse-count").textContent = "Erro ao carregar";
  }
}

function renderVerses(verses, englishVerses, englishError) {
  verseList.replaceChildren();
  const isParallel = Array.isArray(englishVerses);
  parallelHeadings.hidden = !isParallel;
  if (englishError) {
    const notice = document.createElement("p");
    notice.className = "parallel-error";
    notice.textContent = englishError;
    verseList.append(notice);
  }
  for (const verse of verses) {
    const [number, text] = Object.entries(verse)[0] || [];
    const row = document.createElement("p");
    row.className = "verse";
    const isImportant = IMPORTANT_VERSES.has(`${currentBookId}:${currentChapter}:${number}`);
    row.classList.toggle("is-highlighted", highlightsEnabled && isImportant);
    row.dataset.important = String(isImportant);
    if (isImportant) {
      row.title = "Versículo conhecido e frequentemente citado";
    }
    const verseNumber = document.createElement("span");
    verseNumber.className = "verse-number";
    verseNumber.textContent = number || "";
    const verseText = document.createElement("span");
    verseText.className = "verse-text";
    verseText.append(sanitizeInlineMarkup(text || ""));
    row.append(verseNumber, verseText);
    if (isParallel) {
      row.classList.add("verse-parallel");
      const englishText = document.createElement("span");
      englishText.className = "verse-text verse-text-english";
      englishText.append(sanitizeInlineMarkup(englishVerses[Number(number) - 1] || ""));
      row.append(englishText);
    }
    verseList.append(row);
  }
}

function sanitizeInlineMarkup(markup) {
  const parsed = new DOMParser().parseFromString(markup, "text/html");
  const fragment = document.createDocumentFragment();
  for (const node of parsed.body.childNodes) {
    fragment.append(copySafeNode(node));
  }
  return fragment;
}

function copySafeNode(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    return document.createTextNode(node.textContent);
  }
  if (node.nodeType !== Node.ELEMENT_NODE ||
      (node.tagName !== "SPAN" && node.tagName !== "EM")) {
    return document.createTextNode(node.textContent || "");
  }

  const span = document.createElement(node.tagName === "EM" ? "em" : "span");
  const style = node.style;
  if (style.fontStyle === "italic") span.style.fontStyle = "italic";
  if (style.textTransform === "uppercase") span.style.textTransform = "uppercase";
  if (style.fontVariant === "small-caps") span.style.fontVariant = "small-caps";
  for (const child of node.childNodes) span.append(copySafeNode(child));
  return span;
}

function navigateTo(book, chapter) {
  currentBookId = book.id;
  currentChapter = chapter;
  setActiveTestament(book.testament);
  saveReadingPosition();
  bookSearch.value = "";
  renderBooks();
  renderChapterOptions();
  renderNavigation();
  loadChapter();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function selectBook(bookId) {
  const book = books.find((item) => item.id === bookId);
  navigateTo(book, book.chapters[0]);
}

async function start() {
  try {
    if (!bibleData) {
      throw new Error("O arquivo local de dados da Bíblia não foi carregado.");
    }
    books = bibleData.catalog;
    const oldBooks = books.filter((book) => book.testament === "at");
    const newBooks = books.filter((book) => book.testament === "nt");
    updateCompletedBookCount();
    document.querySelector("#old-count").textContent = oldBooks.length;
    document.querySelector("#new-count").textContent = newBooks.length;
    currentBookId = oldBooks[0].id;
    const savedPosition = localStorage.getItem(READING_POSITION_STORAGE_KEY);
    const [savedBookId, savedChapter] = savedPosition?.split(":").map(Number) || [];
    const savedBook = books.find((book) => book.id === savedBookId);
    if (savedBook?.chapters.includes(savedChapter)) {
      currentBookId = savedBook.id;
      currentChapter = savedChapter;
      setActiveTestament(savedBook.testament);
    }
    renderBooks();
    renderChapterOptions();
    renderNavigation();
    await loadChapter();
  } catch (error) {
    verseList.innerHTML = "";
    const message = document.createElement("p");
    message.className = "empty-search";
    message.textContent = `Não foi possível iniciar o leitor: ${error.message}`;
    verseList.append(message);
  }
}

document.querySelectorAll(".testament-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    setActiveTestament(tab.dataset.testament);
    bookSearch.value = "";
    renderBooks();
  });
});

bookSearch.addEventListener("input", renderBooks);
function updateHighlightsToggle() {
  highlightsToggle.textContent = highlightsEnabled ? "Destaques ativos" : "Destacar";
  highlightsToggle.setAttribute("aria-label", highlightsEnabled
    ? "Desativar destaque de versículos importantes"
    : "Destacar versículos importantes");
  highlightsToggle.setAttribute("aria-pressed", String(highlightsEnabled));
  highlightsToggle.classList.toggle("is-active", highlightsEnabled);
}

updateHighlightsToggle();
highlightsToggle.addEventListener("click", () => {
  highlightsEnabled = !highlightsEnabled;
  updateHighlightsToggle();
  localStorage.setItem(HIGHLIGHTS_STORAGE_KEY, String(highlightsEnabled));
  verseList.querySelectorAll(".verse[data-important='true']").forEach((verse) => {
    verse.classList.toggle("is-highlighted", highlightsEnabled);
  });
});
libraryToggle.addEventListener("click", () => {
  setLibraryHidden(!layout.classList.contains("library-hidden"));
});
themeToggle.addEventListener("click", () => {
  const currentTheme = document.documentElement.dataset.theme;
  setTheme(THEMES[(THEMES.indexOf(currentTheme) + 1) % THEMES.length]);
});
chapterSelect.addEventListener("change", () => {
  currentChapter = Number(chapterSelect.value);
  saveReadingPosition();
  renderNavigation();
  loadChapter();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

document.addEventListener("keydown", (event) => {
  if (event.target instanceof HTMLElement &&
      event.target.closest("input, select, textarea, [contenteditable='true']")) {
    return;
  }
  if (event.key === "/" && document.activeElement !== bookSearch) {
    event.preventDefault();
    bookSearch.focus();
  }
  if (event.key === "ArrowLeft" && !previousButton.disabled) previousButton.click();
  if (event.key === "ArrowRight" && !nextButton.disabled) nextButton.click();
});

setLibraryHidden(localStorage.getItem(LIBRARY_STORAGE_KEY) === "true");
activeVersion = localStorage.getItem(VERSION_STORAGE_KEY) === "BKJ" ? "BKJ" : "ACF";
versionSelect.value = activeVersion;
parallelModeSelect.value = parallelMode;
parallelModeControl.hidden = false;
versionName.textContent = activeVersion === "ACF" ? "Almeida Corrigida Fiel" : "King James Bible 1611";
versionSelect.addEventListener("change", () => {
  activeVersion = versionSelect.value;
  parallelModeControl.hidden = false;
  versionName.textContent = activeVersion === "ACF" ? "Almeida Corrigida Fiel" : "King James Bible 1611";
  localStorage.setItem(VERSION_STORAGE_KEY, activeVersion);
  loadChapter();
});
parallelModeSelect.addEventListener("change", () => {
  parallelMode = parallelModeSelect.value;
  localStorage.setItem(PARALLEL_MODE_STORAGE_KEY, parallelMode);
  loadChapter();
});
const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
setTheme(THEMES.includes(savedTheme) ? savedTheme : "light");
start();
