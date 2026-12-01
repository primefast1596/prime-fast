import mongoose from 'mongoose';

const AttributeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    type: {
      type: String,
      enum: ['select', 'color', 'text'],
      default: 'select',
    },
    values: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

if (mongoose.models.Attribute) {
  mongoose.deleteModel('Attribute');
}

export default mongoose.model('Attribute', AttributeSchema);
