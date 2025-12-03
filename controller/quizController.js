import User from '../models/User.js'
import Question from '../models/Question.js'

export const sendQuestionToUsers = async (bot, questionData) => {
	const users = await User.find()

	users.forEach(u => {
		bot.sendMessage(
			u.chatId,
			`📝 Savol:\n${questionData.question}\n\nA) ${questionData.options.a}\nB) ${questionData.options.b}\nC) ${questionData.options.c}\nD) ${questionData.options.d}`,
			{
				reply_markup: {
					inline_keyboard: [
						[
							{ text: 'A', callback_data: `answer_${questionData._id}_a` },
							{ text: 'B', callback_data: `answer_${questionData._id}_b` },
							{ text: 'C', callback_data: `answer_${questionData._id}_c` },
							{ text: 'D', callback_data: `answer_${questionData._id}_d` }
						]
					]
				}
			}
		)
	})
}
