import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Annotation, Progress } from '../../schemas/user-data.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(Annotation.name) private annotationModel: Model<Annotation>,
    @InjectModel(Progress.name) private progressModel: Model<Progress>,
  ) {}

  async saveProgress(userId: string, bookId: string, pageNum: number): Promise<Progress> {
    return this.progressModel.findOneAndUpdate(
      { userId, bookId: bookId as any },
      { lastPageNum: pageNum },
      { upsert: true, new: true },
    ).exec() as any;
  }

  async getProgress(userId: string, bookId: string): Promise<Progress | null> {
    return this.progressModel.findOne({ userId, bookId: bookId as any }).exec();
  }

  async saveAnnotation(userId: string, bookId: string, data: any): Promise<Annotation> {
    const annotation = new this.annotationModel({
      userId,
      bookId: bookId as any,
      ...data,
    });
    return annotation.save();
  }

  async getAnnotations(userId: string, bookId: string): Promise<Annotation[]> {
    return this.annotationModel.find({ userId, bookId: bookId as any }).exec();
  }
}
