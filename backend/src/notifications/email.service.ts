import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import type { Incidents } from '../entities/entities/Incidents';
import type { MonitorChecks } from '../entities/entities/MonitorChecks';
import type { Monitors } from '../entities/entities/Monitors';

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

export interface SendEmailResult {
  messageId: string;
  accepted: string[];
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly transporter: Transporter | null;
  private readonly smtpFrom: string;
  private readonly isConfigured: boolean;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST')?.trim();
    const portRaw = this.configService.get<string>('SMTP_PORT')?.trim();
    const port = portRaw ? Number(portRaw) : 465;
    const user = this.configService.get<string>('SMTP_USER')?.trim();
    const pass = this.configService.get<string>('SMTP_PASS')?.trim();
    const from = this.configService.get<string>('SMTP_FROM')?.trim();

    if (!host || !user || !pass || Number.isNaN(port)) {
      this.isConfigured = false;
      this.transporter = null;
      this.smtpFrom = from || user || '';
      this.logger.warn(
        'SMTP chưa được cấu hình đầy đủ (cần SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS). Email notification sẽ bị bỏ qua hoặc báo lỗi khi gửi.',
      );
      return;
    }

    this.isConfigured = true;
    this.smtpFrom = from || `NestPing <${user}>`;
    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });

    this.logger.log(`EmailService đã khởi tạo với SMTP ${host}:${port} (secure=${port === 465})`);
  }

  /**
   * Gửi email qua Gmail SMTP. Throw lỗi rõ ràng nếu chưa cấu hình hoặc gửi thất bại.
   */
  async sendEmail(options: SendEmailOptions): Promise<SendEmailResult> {
    if (!this.isConfigured || !this.transporter) {
      throw new Error('SMTP chưa được cấu hình (thiếu SMTP_HOST, SMTP_USER hoặc SMTP_PASS).');
    }

    const recipient = options.to.trim();
    if (!recipient) {
      throw new Error('Địa chỉ email người nhận không được để trống.');
    }

    const info = await this.transporter.sendMail({
      from: this.smtpFrom,
      to: recipient,
      subject: options.subject,
      html: options.html,
    });

    return {
      messageId: info.messageId ?? '',
      accepted: Array.isArray(info.accepted) ? info.accepted.map(String) : [],
    };
  }

  /**
   * Tạo nội dung email cảnh báo khi monitor chuyển sang trạng thái DOWN.
   */
  buildDownEmail(params: {
    monitor: Monitors;
    incident: Incidents;
    lastCheck?: MonitorChecks | null;
  }): { subject: string; html: string } {
    const { monitor, incident, lastCheck } = params;
    const subject = `[NestPing] Website Down - ${monitor.name}`;

    const detectedAt = this.formatTimestamp(incident.detectedAt ?? incident.startedAt);
    const httpStatus =
      lastCheck?.httpStatusCode !== null && lastCheck?.httpStatusCode !== undefined
        ? String(lastCheck.httpStatusCode)
        : null;
    const responseTime =
      lastCheck?.responseTimeMs !== null && lastCheck?.responseTimeMs !== undefined
        ? `${lastCheck.responseTimeMs} ms`
        : null;

    const rows = [
      this.renderRow('Monitor', this.escapeHtml(monitor.name)),
      this.renderRow('URL', `<a href="${this.escapeHtml(monitor.url)}">${this.escapeHtml(monitor.url)}</a>`),
      ...(httpStatus ? [this.renderRow('HTTP Status Code', this.escapeHtml(httpStatus))] : []),
      ...(responseTime ? [this.renderRow('Response Time', this.escapeHtml(responseTime))] : []),
      ...(incident.cause ? [this.renderRow('Cause', this.escapeHtml(incident.cause))] : []),
      this.renderRow('Detected At', this.escapeHtml(detectedAt)),
      this.renderRow('Incident ID', `#${this.escapeHtml(String(incident.id))}`),
    ].join('');

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1f2937;">
        <div style="background: #dc2626; color: #ffffff; padding: 16px 20px; border-radius: 8px 8px 0 0;">
          <h2 style="margin: 0; font-size: 18px;">[NestPing] Website Down Alert</h2>
        </div>
        <div style="border: 1px solid #e5e7eb; border-top: none; padding: 20px; border-radius: 0 0 8px 8px;">
          <p style="margin-top: 0;">Monitor <strong>${this.escapeHtml(monitor.name)}</strong> vừa chuyển sang trạng thái <strong>DOWN</strong>.</p>
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            ${rows}
          </table>
        </div>
      </div>
    `;

    return { subject, html };
  }

  /**
   * Tạo nội dung email thông báo khi monitor khôi phục (RECOVERY).
   */
  buildRecoveryEmail(params: {
    monitor: Monitors;
    incident: Incidents;
  }): { subject: string; html: string } {
    const { monitor, incident } = params;
    const subject = `[NestPing] Website Recovered - ${monitor.name}`;

    const resolvedAt = this.formatTimestamp(incident.resolvedAt ?? new Date());
    const downtime =
      incident.durationSeconds !== null && incident.durationSeconds !== undefined
        ? this.formatDuration(incident.durationSeconds)
        : null;

    const rows = [
      this.renderRow('Monitor', this.escapeHtml(monitor.name)),
      this.renderRow('URL', `<a href="${this.escapeHtml(monitor.url)}">${this.escapeHtml(monitor.url)}</a>`),
      this.renderRow('Recovered At', this.escapeHtml(resolvedAt)),
      ...(downtime ? [this.renderRow('Downtime Duration', this.escapeHtml(downtime))] : []),
      this.renderRow('Incident ID', `#${this.escapeHtml(String(incident.id))}`),
    ].join('');

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1f2937;">
        <div style="background: #16a34a; color: #ffffff; padding: 16px 20px; border-radius: 8px 8px 0 0;">
          <h2 style="margin: 0; font-size: 18px;">[NestPing] Website Recovered</h2>
        </div>
        <div style="border: 1px solid #e5e7eb; border-top: none; padding: 20px; border-radius: 0 0 8px 8px;">
          <p style="margin-top: 0;">Monitor <strong>${this.escapeHtml(monitor.name)}</strong> đã hoạt động trở lại bình thường.</p>
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            ${rows}
          </table>
        </div>
      </div>
    `;

    return { subject, html };
  }

  private renderRow(label: string, valueHtml: string): string {
    return `
      <tr>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e5e7eb; color: #6b7280; width: 160px;"><strong>${label}</strong></td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e5e7eb;">${valueHtml}</td>
      </tr>
    `;
  }

  private formatTimestamp(date: Date | string): string {
    const parsed = date instanceof Date ? date : new Date(date);
    return Number.isNaN(parsed.getTime()) ? String(date) : parsed.toISOString();
  }

  private formatDuration(totalSeconds: number): string {
    const seconds = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    const parts: string[] = [];
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    if (remainingSeconds > 0 || parts.length === 0) parts.push(`${remainingSeconds}s`);
    return parts.join(' ');
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
