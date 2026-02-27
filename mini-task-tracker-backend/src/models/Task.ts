import mongoose, { Document, Model, Schema } from 'mongoose';

export type TaskStatus = 'pending' | 'completed';

export interface ITask extends Document {
  title: string;
  description?: string;
  status: TaskStatus;
  dueDate?: Date;
  owner: mongoose.Types.ObjectId;
  createdAt: Date;
}

interface ITaskModel extends Model<ITask> {}

const taskSchema = new Schema<ITask, ITaskModel>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'completed'],
      default: 'pending',
      index: true,
    },
    dueDate: {
      type: Date,
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  },
);

taskSchema.index({ owner: 1, status: 1 });

export const Task = mongoose.model<ITask, ITaskModel>('Task', taskSchema);

