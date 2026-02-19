import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

@Schema({ timestamps: true })
export class Page extends Document {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Book', required: true })
  book_id: MongooseSchema.Types.ObjectId;

  @Prop({ required: true })
  page_num: number;

  @Prop()
  page_hash: string;

  @Prop()
  html_content: string;

  @Prop()
  text_content: string;

  @Prop({ type: Object })
  footer_metadata: any;

  @Prop()
  is_hyphenated: boolean;

  @Prop({ type: Object })
  structure: any;
}

export const PageSchema = SchemaFactory.createForClass(Page);

// Índices para busca rápida
PageSchema.index({ book_id: 1, page_num: 1 }, { unique: true });
