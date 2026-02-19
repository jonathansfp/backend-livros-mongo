import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { Book } from '../../schemas/book.schema';

@Injectable()
export class BooksService {
  constructor(@InjectModel(Book.name) private bookModel: Model<Book>) {}

  async findAll(): Promise<Book[]> {
    const books = await this.bookModel.find().exec();
    // Auto-populate slugs if missing for existing books
    for (const book of books) {
      if (!book.slug) {
        book.slug = this.generateSlug(book.book_name);
        await book.save();
      }
    }
    return books;
  }

  async findOne(idOrSlug: string): Promise<Book> {
    if (isValidObjectId(idOrSlug)) {
        const book = await this.bookModel.findById(idOrSlug).exec();
        if (book) return book;
    }
    return this.findBySlug(idOrSlug);
  }

  async findBySlug(slug: string): Promise<Book> {
    const book = await this.bookModel.findOne({ slug }).exec();
    if (!book) throw new NotFoundException('Livro não encontrado');
    return book;
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  async findByName(name: string): Promise<Book> {
    const book = await this.bookModel.findOne({ book_name: name }).exec();
    if (!book) throw new NotFoundException('Livro não encontrado');
    return book;
  }
}
