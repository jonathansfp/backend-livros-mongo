import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { PagesService } from './pages.service';

@Controller('dt/books')
export class PagesController {
  constructor(private readonly pagesService: PagesService) {}

  @Get(':id/page/:num')
  async findPage(
    @Param('id') id: string,
    @Param('num', ParseIntPipe) num: number,
  ) {
    return this.pagesService.findByPage(id, num);
  }

  @Get(':id/chapters')
  async getChapters(@Param('id') id: string) {
    return this.pagesService.findChapters(id);
  }
}
