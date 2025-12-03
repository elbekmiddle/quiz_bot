import mongoose from 'mongoose'

const questionSchema = new mongoose.Schema({
	question: String,
	options: {
		a: String,
		b: String,
		c: String,
		d: String
	},
	correct: String, // a | b | c | d
	createdAt: { type: Date, default: Date.now },
	timesAnswered: { type: Number, default: 0 },
	timesCorrect: { type: Number, default: 0 }
})

export default mongoose.model('Question', questionSchema)
