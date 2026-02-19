import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

@Schema({ timestamps: true })
export class Annotation extends Document {
  @Prop({ required: true })
  userId: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Book', required: true })
  bookId: MongooseSchema.Types.ObjectId;

  @Prop({ required: true })
  pageNum: number;

  @Prop({ type: Object, required: true })
  coordinates: {
    bbox: number[];
    text: string;
  };

  @Prop()
  note: string;

  @Prop({ default: 'highlight' })
  type: string; // 'highlight', 'note'
}

export const AnnotationSchema = SchemaFactory.createForClass(Annotation);

@Schema({ timestamps: true })
export class Progress extends Document {
  @Prop({ required: true })
  userId: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Book', required: true })
  bookId: MongooseSchema.Types.ObjectId;

  @Prop({ required: true })
  lastPageNum: number;
}

export const ProgressSchema = SchemaFactory.createForClass(Progress);

// Índice para progresso (um por usuário por livro)
ProgressSchema.index({ userId: 1, bookId: 1 }, { unique: true });
