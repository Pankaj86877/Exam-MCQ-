declare module "word-extractor" {
  interface WordDocument {
    getBody(): string;
    getHeaders(): string;
    getFooters(): string;
    getFootnotes(): string;
    getEndnotes(): string;
  }

  export default class WordExtractor {
    extract(filePath: string | Buffer): Promise<WordDocument>;
  }
}
