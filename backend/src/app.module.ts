import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ActivitiesModule } from './modules/activities/activities.module';
import { CatalogsModule } from './modules/catalogs/catalogs.module';
import { ChatModule } from './modules/chat/chat.module';
import { ExperimentsModule } from './modules/experiments/experiments.module';
import { HealthModule } from './modules/health/health.module';
import { PredictionsModule } from './modules/predictions/predictions.module';
import { PrismaModule } from './shared/prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local'],
    }),
    PrismaModule,
    HealthModule,
    CatalogsModule,
    PredictionsModule,
    ActivitiesModule,
    ChatModule,
    ExperimentsModule,
  ],
})
export class AppModule {}
