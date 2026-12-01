import { Module } from '@nestjs/common';
import { ExperimentsModule } from '../experiments/experiments.module';
import { ChatController } from './chat.controller';
import { ChatRepository } from './chat.repository';
import { ChatService } from './chat.service';
import { ChatToolsService } from './chat-tools.service';
import { FoundryClient } from './foundry.client';
import { LocalAssistantEngine } from './local-assistant.engine';

@Module({
  imports: [ExperimentsModule],
  controllers: [ChatController],
  providers: [
    ChatRepository,
    ChatToolsService,
    FoundryClient,
    LocalAssistantEngine,
    ChatService,
  ],
})
export class ChatModule {}
