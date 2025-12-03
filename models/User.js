import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
	chatId: { type: Number, unique: true },
	username: { type: String },
	rating: { type: Number, default: 0 },
	totalQuestions: { type: Number, default: 0 },
	correctAnswers: { type: Number, default: 0 },
	lastActive: { type: Date, default: Date.now },
	isAdmin: { type: Boolean, default: false }
})

export default mongoose.model('User', userSchema)