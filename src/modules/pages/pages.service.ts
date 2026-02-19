import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Page } from '../../schemas/page.schema';

import { BooksService } from '../books/books.service';

@Injectable()
export class PagesService {
  constructor(
    @InjectModel(Page.name) private pageModel: Model<Page>,
    private booksService: BooksService
  ) {}

  private decodeHtmlEntities(text: string): string {
    if (!text) return text;
    return text
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');
  }

  private cleanHtmlContent(html: string): string {
    if (!html) return html;
    
    // 1. Force font family to Roboto and remove hardcoded colors
    let cleaned = html.replace(/font-family\s*:\s*[^;"]+/gi, "font-family:'Roboto', sans-serif");
    cleaned = cleaned.replace(/color\s*:\s*[^;"]+/gi, 'color:inherit');
    
    // 2. Remove hardcoded background colors
    cleaned = cleaned.replace(/background-color\s*:\s*[^;"]+/gi, 'background-color:transparent');

    // 2.5 Support dynamic font scaling
    cleaned = cleaned.replace(/font-size:([0-9.]+)pt/gi, 'font-size:calc($1pt * var(--font-scale, 1))');
    cleaned = cleaned.replace(/font-size:([0-9.]+)px/gi, 'font-size:calc($1px * var(--font-scale, 1))');
    
    // 3. Remove "Ghost Symbols" (tiny junk images or stylized dividers with base64)
    // Targeting specific infinity/knot symbol on p.96 and others
    cleaned = cleaned.replace(/<img[^>]*src="data:image\/[^;]+;base64,[^"]*"[^>]*style="[^"]*transform:matrix\(-.3243377[^>]*>/gi, '');
    cleaned = cleaned.replace(/<img[^>]*src="data:image\/[^;]+;base64,[^"]*"[^>]*style="[^"]*transform:matrix\([^>]*0\.0000[^>]*>/gi, ''); // Tiny scale images
    cleaned = cleaned.replace(/<div[^>]*>\s*<img[^>]*src="data:image\/[^;]+;base64,[^"]*"[^>]*>\s*<\/div>/gi, '');
    cleaned = cleaned.replace(/<img[^>]*src="data:image\/[^;]+;base64,[^"]*"[^>]*style="[^"]*(?:width|height):\s*[0-5]pt[^"]*"[^>]*>/gi, '');
    cleaned = cleaned.replace(/<img[^>]*src="data:image\/[^;]+;base64,[^"]*"[^>]*style="[^"]*(?:width|height):\s*[0-5]px[^"]*"[^>]*>/gi, '');
    
    // 3.5 Remove common OCR residuals (symbols like infinity if they appear as text or small icons)
    cleaned = cleaned.replace(/∞/g, ''); // Direct infinity symbol removal if decoded as text

    // 4. Remove metadata headers often found in these PDFs
    // e.g. "CARTAS, MANUSCRITOS, DIÁRIOS, ATAS E NOTAS Vol.2 | 17"
    cleaned = cleaned.replace(/(?:CARTAS|MANUSCRITOS|DIÁRIOS|ATAS|NOTAS)[^<]*\|\s*\d+/gi, '');
    cleaned = cleaned.replace(/COLEÇÃO ELLEN G\. WHITE[^<]*/gi, '');

    return cleaned;
  }


  private async resolveBookId(idOrSlug: string): Promise<string> {
    const book = await this.booksService.findOne(idOrSlug);
    return book._id.toString();
  }

  async findByPage(bookIdOrSlug: string, pageNum: number): Promise<Page> {
    const bookId = await this.resolveBookId(bookIdOrSlug);
    const page = await this.pageModel.findOne({ 
      book_id: bookId as any, 
      page_num: pageNum 
    }).exec();
    
    if (!page) throw new NotFoundException(`Página ${pageNum} não encontrada para o livro ${bookId}`);
    
    page.html_content = this.cleanHtmlContent(page.html_content);
    return page;
  }

  async findChapters(bookIdOrSlug: string): Promise<any[]> {
    const bookId = await this.resolveBookId(bookIdOrSlug);
    const mongoose = require('mongoose');
    const oid = new mongoose.Types.ObjectId(bookId);

    const pages = await this.pageModel.find({
      book_id: oid,
      $or: [
        { 'structure.is_chapter': true },
        { 'structure.title': { $exists: true, $ne: '' } },
        // Stricter regex to catch "Capítulo <number>" specifically
        { 'html_content': { $regex: /Cap[&#\w;]*tulo\s+(?:[IVXLCDM]+|\d+)/i } },
        { 'html_content': { $regex: /Cap\.\s+(?:[IVXLCDM]+|\d+)/i } },
        { 'html_content': { $regex: /Sumário|Sum&#xe1;rio|Prefácio|Pref&#xe1;cio|Introdução|Introdu&#xe7;&#xe3;o/i } }
      ]
    })
    .sort({ page_num: 1 })
    .select('page_num structure.title html_content')
    .exec();

    return pages.map(p => {
      let title = p.structure?.title;
      
      if (!title) {
        const html = p.html_content;
        const patterns = [
           /Cap[&#\w;]*tulo\s+([IVXLCDM]+|\d+)/i,
           /Cap\.\s+([IVXLCDM]+|\d+)/i,
           /(Introdução|Introdu&#xe7;&#xe3;o|Prefácio|Pref&#xe1;cio|Sumário|Sum&#xe1;rio|Conclusão|Conclu&#x73;&#xe3;o|Apêndice|Ap&#xea;ndice)/i
        ];

        for (const pattern of patterns) {
          const match = html.match(pattern);
          if (match) {
            // Se o pattern tem grupo de captura e o match tem o grupo
            if (match[1]) {
              title = match[1].length < 20 ? match[0].replace(/<[^>]*>/g, '').trim() : match[1].trim();
            } else {
              title = match[0].replace(/<[^>]*>/g, '').trim(); 
            }
            break;
          }
        }
      }

      return {
        page_num: p.page_num,
        title: this.decodeHtmlEntities(title) || `Página ${p.page_num}`
      };
    })
    .filter((v, i, a) => i === 0 || v.title !== a[i - 1].title);
  }

  async findFirstPage(bookIdOrSlug: string): Promise<Page> {
    const bookId = await this.resolveBookId(bookIdOrSlug);
    const page = await this.pageModel.findOne({ book_id: bookId as any })
      .sort({ page_num: 1 })
      .exec();
    if (!page) throw new NotFoundException('Livro está vazio');
    return page;
  }

  async countByBook(bookIdOrSlug: string): Promise<number> {
    const bookId = await this.resolveBookId(bookIdOrSlug);
    return this.pageModel.countDocuments({ book_id: bookId as any }).exec();
  }
}
