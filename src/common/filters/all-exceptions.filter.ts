import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error.';
    let errors: string[] = [];

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse() as any;

      if (statusCode === HttpStatus.TOO_MANY_REQUESTS) {
        message = 'Too many requests.';
        errors = ['Please wait a minute before trying again.'];
      } else if (typeof body === 'string') {
        message = body;
      } else if (Array.isArray(body?.message)) {
        message = 'Validation failed.';
        errors = body.message;
      } else {
        message = body?.message ?? exception.message;
        errors = Array.isArray(body?.errors) ? body.errors : [];
      }
    } else if (exception instanceof QueryFailedError) {
      const code = (exception as any).driverError?.code;
      if (code === 'ER_DUP_ENTRY') {
        statusCode = HttpStatus.CONFLICT;
        message = 'Duplicate record.';
        errors = ['A record with the same unique value already exists.'];
      } else if (code === 'ER_ROW_IS_REFERENCED_2' || code === 'ER_ROW_IS_REFERENCED') {
        statusCode = HttpStatus.CONFLICT;
        message = 'Record is in use.';
        errors = ['This record is still referenced by other records.'];
      } else if (code === 'ER_NO_REFERENCED_ROW_2' || code === 'ER_NO_REFERENCED_ROW') {
        statusCode = HttpStatus.BAD_REQUEST;
        message = 'Invalid reference.';
        errors = ['A referenced record does not exist.'];
      } else {
        this.logger.error(exception.message, exception.stack);
      }
    } else {
      this.logger.error(exception as any);
    }

    res.status(statusCode).json({
      success: false,
      statusCode,
      message,
      errors,
      timestamp: new Date().toISOString(),
    });
  }
}
