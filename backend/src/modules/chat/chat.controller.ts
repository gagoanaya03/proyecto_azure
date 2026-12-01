import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatRequestDto } from './dto/chat-request.dto';

@Controller()
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('chat')
  async sendMessage(@Body() dto: ChatRequestDto) {
    return this.chatService.handleMessage(dto);
  }

  @Get('api/assistant/sessions/:sessionId')
  async getSessionHistory(@Param('sessionId') sessionId: string) {
    return this.chatService.getSessionHistory(sessionId);
  }

  @Delete('api/assistant/sessions/:sessionId/focus')
  clearSessionFocus(@Param('sessionId') sessionId: string) {
    return this.chatService.clearSessionFocus(sessionId);
  }
}
