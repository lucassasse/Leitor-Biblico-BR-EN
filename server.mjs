import { readFile, readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const DATA_DIR = resolve(ROOT, "acf-json");
const WEB_DIR = resolve(ROOT, "web");
const CHAPTER_PATTERN = /^(at|nt)_book-(\d+)_chapter-(\d+)\.json$/;
const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

let catalogPromise;

async function loadCatalog() {
  const [namesContent, entries] = await Promise.all([
    readFile(resolve(DATA_DIR, "_books.json"), "utf8"),
    readdir(DATA_DIR, { withFileTypes: true }),
  ]);
  const names = JSON.parse(namesContent);
  const books = new Map();

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const match = CHAPTER_PATTERN.exec(entry.name);
    if (!match) continue;

    const [, testament, rawBookId, rawChapter] = match;
    const id = Number(rawBookId);
    const chapter = Number(rawChapter);
    if (!Number.isSafeInteger(id) || !Number.isSafeInteger(chapter)) continue;

    let book = books.get(id);
    if (!book) {
      book = {
        id,
        name: names[String(id)] ?? `Livro ${id}`,
        testament,
        chapters: [],
      };
      books.set(id, book);
    }
    book.chapters.push(chapter);
  }

  return [...books.values()]
    .sort((a, b) => {
      const testamentOrder = (a.testament === "at" ? 0 : 1) -
        (b.testament === "at" ? 0 : 1);
      return testamentOrder || a.id - b.id;
    })
    .map((book) => ({
      ...book,
      chapters: book.chapters.sort((a, b) => a - b),
    }));
}

function getCatalog() {
  catalogPromise ??= loadCatalog();
  return catalogPromise;
}

function respondJson(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  response.end(body);
}

async function serveChapter(url, response) {
  const rawBookId = url.searchParams.get("book") ?? "";
  const rawChapter = url.searchParams.get("chapter") ?? "";
  if (!/^[1-9]\d*$/.test(rawBookId) || !/^[1-9]\d*$/.test(rawChapter)) {
    respondJson(response, 400, { error: "Livro e capítulo devem ser números." });
    return;
  }

  const bookId = Number(rawBookId);
  const chapter = Number(rawChapter);
  if (!Number.isSafeInteger(bookId) || !Number.isSafeInteger(chapter)) {
    respondJson(response, 400, { error: "Livro e capítulo devem ser números." });
    return;
  }
  if (bookId < 1 || chapter < 1) {
    respondJson(response, 400, { error: "Livro e capítulo devem ser positivos." });
    return;
  }

  const book = (await getCatalog()).find((item) => item.id === bookId);
  if (!book || !book.chapters.includes(chapter)) {
    respondJson(response, 404, { error: "Este capítulo não foi encontrado." });
    return;
  }

  const filename = `${book.testament}_book-${bookId}_chapter-${chapter}.json`;
  const contents = await readFile(resolve(DATA_DIR, filename), "utf8");
  respondJson(response, 200, JSON.parse(contents));
}

async function serveStatic(pathname, request, response) {
  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const filePath = resolve(WEB_DIR, `.${requestedPath}`);
  const relativePath = relative(WEB_DIR, filePath);
  if (relativePath.startsWith("..") || isAbsolute(relativePath)) {
    respondJson(response, 404, { error: "Arquivo não encontrado." });
    return;
  }

  let contents;
  try {
    contents = await readFile(filePath);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "EISDIR") {
      respondJson(response, 404, { error: "Arquivo não encontrado." });
      return;
    }
    throw error;
  }

  response.writeHead(200, {
    "Content-Type": MIME_TYPES[extname(filePath)] ?? "application/octet-stream",
    "Content-Length": contents.length,
    "Cache-Control": "no-store",
  });
  response.end(request.method === "HEAD" ? undefined : contents);
}

const server = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end();
    return;
  }

  let url;
  let pathname;
  try {
    url = new URL(request.url, "http://localhost");
    pathname = decodeURIComponent(url.pathname);
  } catch {
    respondJson(response, 400, { error: "Endereço inválido." });
    return;
  }

  try {
    if (request.method === "GET" && pathname === "/api/catalog") {
      respondJson(response, 200, await getCatalog());
      return;
    }
    if (request.method === "GET" && pathname === "/api/chapter") {
      await serveChapter(url, response);
      return;
    }
    await serveStatic(pathname, request, response);
  } catch (error) {
    console.error("Erro ao processar requisição:", error);
    if (!response.headersSent) {
      respondJson(response, 500, { error: "Não foi possível processar a requisição." });
    } else {
      response.destroy(error);
    }
  }
});

const port = Number(process.env.PORT ?? 8000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT deve ser um número entre 1 e 65535.");
}

server.listen(port, "127.0.0.1", () => {
  console.log(`Leitor disponível em http://127.0.0.1:${port}`);
});
