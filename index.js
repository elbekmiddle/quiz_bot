import dotenv from 'dotenv'
import express from "express"
dotenv.config()


import TelegramBot from 'node-telegram-bot-api'
import mongoose from 'mongoose'

import User from './models/User.js'
import Question from './models/Question.js'

const app = express()


const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: true })


app.get('/ping', (req, res) => {
	res.send('pong')
})

app.listen(process.env.PORT || 3000, () => {
	console.log('🌐 Keep alive server ishga tushdi')
})


// MongoDB ulanish
mongoose
	.connect(process.env.MONGO_URI)
	.then(() => console.log('✅ MongoDB ulandi'))
	.catch(err => console.log('❌ Mongo xato:', err.message))

const adminState = {} // Admin savol qo‘shish state
const userQuizState = {} // User test state

// ==============================
// /start va test tugmalari
// ==============================
bot.on('message', async msg => {
	const chatId = msg.chat.id
	let user = await User.findOne({ chatId })

	if (!user) {
		user = await User.create({
			chatId,
			username: msg.from.username || msg.from.first_name,
			rating: 0,
			correctAnswers: 0,
			totalQuestions: 0,
			isAdmin: false
		})
	}

	// Admin step-by-step savol qo‘shish
	if (user.isAdmin && adminState[chatId]) {
		const state = adminState[chatId]

		switch (state.step) {
			case 1:
				state.data.question = msg.text
				state.step++
				return bot.sendMessage(chatId, 'A varianti:')
			case 2:
				state.data.a = msg.text
				state.step++
				return bot.sendMessage(chatId, 'B varianti:')
			case 3:
				state.data.b = msg.text
				state.step++
				return bot.sendMessage(chatId, 'C varianti:')
			case 4:
				state.data.c = msg.text
				state.step++
				return bot.sendMessage(chatId, 'D varianti:')
			case 5:
				state.data.d = msg.text
				state.step++
				return bot.sendMessage(chatId, 'To‘g‘ri javob (a/b/c/d):')
			case 6:
				const ans = msg.text.toLowerCase()
				if (!['a', 'b', 'c', 'd'].includes(ans)) {
					return bot.sendMessage(chatId, 'Faqat a, b, c yoki d yozing:')
				}

				state.data.correct = ans
				const q = new Question({
					question: state.data.question,
					options: {
						a: state.data.a,
						b: state.data.b,
						c: state.data.c,
						d: state.data.d
					},
					correct: state.data.correct,
					timesAnswered: 0,
					timesCorrect: 0
				})
				await q.save()

				bot.sendMessage(chatId, '✅ Savol saqlandi!')
				delete adminState[chatId]
				return
		}
	}

	// /start komandasi
	if (msg.text === '/start') {
		const buttons = [
			[{ text: '📝 Testni boshlash', callback_data: 'start_quiz' }],
			[{ text: '📊 Reytingimni ko‘rish', callback_data: 'view_rating' }]
		]
		if (user.isAdmin) {
			buttons.push(
				[{ text: '➕ Savol qo‘shish', callback_data: 'add_question' }],
				[{ text: '📝 Savollar ro‘yxati', callback_data: 'list_questions' }]
			)
		}

		return bot.sendMessage(chatId, '👋 Salom! Tugmalardan foydalaning:', {
			reply_markup: { inline_keyboard: buttons }
		})
	}
})

// ==============================
// Callback query
// ==============================
bot.on('callback_query', async query => {
	const chatId = query.message.chat.id
	const data = query.data
	const user = await User.findOne({ chatId })
	if (!user) return

	// Admin tugmalari
	if (user.isAdmin) {
		if (data === 'add_question') {
			adminState[chatId] = { step: 1, data: {} }
			await bot.answerCallbackQuery(query.id)
			return bot.sendMessage(chatId, 'Savol matnini kiriting:')
		}

		if (data === 'list_questions') {
			const questions = await Question.find().sort({ createdAt: -1 })
			let msg = '📝 Savollar:\n'
			questions.forEach((q, i) => {
				msg += `${i + 1}. ${q.question} (✅ ${q.timesCorrect}/${q.timesAnswered})\n`
			})
			await bot.answerCallbackQuery(query.id)
			return bot.sendMessage(chatId, msg)
		}
	}

	// User tugmalari
	if (data === 'view_rating') {
		await bot.answerCallbackQuery(query.id)
		return bot.sendMessage(
			chatId,
			`⭐ Reyting: ${user.rating}\n✅ To‘g‘ri javoblar: ${user.correctAnswers}\n📝 Umumiy savollar: ${user.totalQuestions}`
		)
	}

	if (data === 'start_quiz') {
		await bot.answerCallbackQuery(query.id)
		return startNextQuestion(chatId)
	}

	if (data.startsWith('ans_')) {
		const [_, qId, answer] = data.split('_')
		const question = await Question.findById(qId)
		if (!question) return

		user.totalQuestions++
		question.timesAnswered++

		if (answer === question.correct) {
			user.correctAnswers++
			user.rating++
			question.timesCorrect++
			await user.save()
			await question.save()
			await bot.answerCallbackQuery(query.id, { text: '✅ To‘g‘ri!' })
			return startNextQuestion(chatId)
		} else {
			await user.save()
			await question.save()
			await bot.answerCallbackQuery(query.id, { text: '❌ Xato!' })
			return startNextQuestion(chatId)
		}
	}
})

// ==============================
// Foydalanuvchiga savol yuborish
// ==============================
async function sendQuestion(chatId, q) {
	return bot.sendMessage(
		chatId,
		`📝 Savol:\n${q.question}\n\nA) ${q.options.a}\nB) ${q.options.b}\nC) ${q.options.c}\nD) ${q.options.d}`,
		{
			reply_markup: {
				inline_keyboard: [
					[
						{ text: 'A', callback_data: `ans_${q._id}_a` },
						{ text: 'B', callback_data: `ans_${q._id}_b` },
						{ text: 'C', callback_data: `ans_${q._id}_c` },
						{ text: 'D', callback_data: `ans_${q._id}_d` }
					],
					[{ text: '📊 Reytingimni ko‘rish', callback_data: 'view_rating' }]
				]
			}
		}
	)
}

// ==============================
// Keyingi savol
// ==============================
async function startNextQuestion(chatId) {
	const questions = await Question.find()
	if (!questions.length) return bot.sendMessage(chatId, '❌ Savollar hali mavjud emas!')

	if (!userQuizState[chatId]) userQuizState[chatId] = { asked: [] }

	const remaining = questions.filter(q => !userQuizState[chatId].asked.includes(q._id.toString()))
	if (!remaining.length) return bot.sendMessage(chatId, '🎉 Savollar tugadi!')

	const q = remaining[Math.floor(Math.random() * remaining.length)]
	userQuizState[chatId].asked.push(q._id.toString())

	return sendQuestion(chatId, q)
}
