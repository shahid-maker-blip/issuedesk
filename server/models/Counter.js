import mongoose from 'mongoose';

// Gives each ticket a short number (1001, 1002, ...) that people can quote.
const counterSchema = new mongoose.Schema({
  _id: String,
  value: { type: Number, default: 1000 },
});

const Counter = mongoose.model('Counter', counterSchema);

export async function nextTicketNumber() {
  await Counter.updateOne({ _id: 'ticket' }, { $setOnInsert: { value: 1000 } }, { upsert: true });
  const counter = await Counter.findOneAndUpdate(
    { _id: 'ticket' },
    { $inc: { value: 1 } },
    { returnDocument: 'after' }
  );
  return counter.value;
}
