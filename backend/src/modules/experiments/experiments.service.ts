import { Injectable } from '@nestjs/common';
import { EXPERIMENTS_SUMMARY_DATA } from './experiments.data';

@Injectable()
export class ExperimentsService {
  getSummary() {
    return EXPERIMENTS_SUMMARY_DATA;
  }
}
