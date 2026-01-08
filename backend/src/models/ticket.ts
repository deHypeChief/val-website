import mongoose, { Schema, Document } from 'mongoose';

export interface ITicket extends Document {
  bankName: string;
  senderName: string;
  nickname: string;
  code: string;
  paid?: boolean;
  status: 'pending' | 'received';
  createdAt: Date;
}

const TicketSchema: Schema = new Schema<ITicket>({
  bankName: { type: String, required: false },
  senderName: { type: String, required: false },
  nickname: { type: String, required: true },
  code: { type: String, required: true, unique: true },
  paid: { type: Boolean, default: false },
  status: { type: String, enum: ['pending', 'received'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

export const Ticket = mongoose.models.Ticket ?? mongoose.model<ITicket>('Ticket', TicketSchema);
