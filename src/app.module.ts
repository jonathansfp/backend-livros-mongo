import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BooksModule } from './modules/books/books.module';
import { PagesModule } from './modules/pages/pages.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('MONGO_URI') || 'mongodb://iageadmin:iagepassword2026@localhost:27017/iagemais_dt?authSource=admin',
      }),
    }),
    BooksModule,
    PagesModule,
    UsersModule,
  ],
})
export class AppModule {}
