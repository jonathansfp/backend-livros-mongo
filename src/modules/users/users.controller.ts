import { Controller, Get, Post, Body, Param, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { UsersService } from './users.service';

@Controller('dt/user')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @UseGuards(AuthGuard('jwt'))
  @Post('progress/:bookId')
  async saveProgress(
    @Request() req,
    @Param('bookId') bookId: string,
    @Body('pageNum') pageNum: number,
  ) {
    return this.usersService.saveProgress(req.user.userId, bookId, pageNum);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('progress/:bookId')
  async getProgress(@Request() req, @Param('bookId') bookId: string) {
    return this.usersService.getProgress(req.user.userId, bookId);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('annotations/:bookId')
  async saveAnnotation(
    @Request() req,
    @Param('bookId') bookId: string,
    @Body() data: any,
  ) {
    return this.usersService.saveAnnotation(req.user.userId, bookId, data);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('annotations/:bookId')
  async getAnnotations(@Request() req, @Param('bookId') bookId: string) {
    return this.usersService.getAnnotations(req.user.userId, bookId);
  }
}
