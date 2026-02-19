import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Book extends Document {
  @Prop({ required: true, unique: true })
  book_name: string;

  @Prop({ unique: true, sparse: true })
  slug: string;

  @Prop()
  total_pages: number;

  @Prop()
  file_hash: string;

  @Prop()
  extraction_date: string;

  @Prop()
  engine: string;
}

export const BookSchema = SchemaFactory.createForClass(Book);
