import type { Language } from '@/app/components/language';

export const orderCopy: Record<Language, {
 back: string; title: string; request: string; orders: string; manager: string;
 introStart: string; profile: string; introEnd: string; coffee: string;
 city: string; astana: string; almaty: string; comment: string; placeholder: string;
 bonus: string; sending: string; send: string; empty: string;
 success: string; whatsappMessage: (id: string) => string;
}> = {
 ru: {
  back: '← Кабинет партнёра', title: 'Заказ партнёра', request: 'Заявка №', orders: 'Мои заявки', manager: 'Связаться с менеджером ↗',
  introStart: 'Контакты возьмём из ', profile: 'вашего профиля', introEnd: '. Отправьте заявку — менеджер свяжется с вами в WhatsApp, уточнит цены, наличие, бонусы и доставку. Оплата согласуется напрямую.',
  coffee: 'Кофе — по розничной цене, без списания бонусов.', city: 'Город', astana: 'Астана', almaty: 'Алматы',
  comment: 'Комментарий / доставка', placeholder: 'Пожелания к заказу и доставке', bonus: 'Хочу использовать бонусы — сумму согласуем с менеджером',
  sending: 'Отправка…', send: 'Отправить заявку', empty: 'Добавьте товары в корзину, чтобы отправить заявку.',
  success: 'Заявка отправлена. Менеджер свяжется с вами для согласования заказа и оплаты.',
  whatsappMessage: id => `Здравствуйте! Моя заявка Sketo № ${id}. Хочу согласовать заказ.`,
 },
 en: {
  back: '← Partner account', title: 'Partner order', request: 'Request no.', orders: 'My requests', manager: 'Contact the manager ↗',
  introStart: "We'll use the contact details from ", profile: 'your profile', introEnd: '. Send your request and a manager will contact you on WhatsApp to confirm prices, availability, bonuses and delivery. Payment is arranged directly.',
  coffee: 'Coffee is sold at retail prices and cannot be paid for with bonuses.', city: 'City', astana: 'Astana', almaty: 'Almaty',
  comment: 'Comment / delivery', placeholder: 'Your order and delivery preferences', bonus: "I'd like to use bonuses — I'll agree the amount with the manager",
  sending: 'Sending…', send: 'Send request', empty: 'Add items to your basket to send a request.',
  success: 'Your request has been sent. A manager will contact you to agree the order and payment.',
  whatsappMessage: id => `Hello! My Sketo request is no. ${id}. I'd like to discuss the order.`,
 },
 kz: {
  back: '← Серіктес кабинеті', title: 'Серіктестік тапсырыс', request: 'Өтінім №', orders: 'Менің өтінімдерім', manager: 'Менеджерге хабарласу ↗',
  introStart: 'Байланыс деректерін ', profile: 'профиліңізден', introEnd: ' аламыз. Өтінімді жіберіңіз — менеджер WhatsApp арқылы хабарласып, бағаларды, тауардың бар-жоғын, бонустарды және жеткізуді нақтылайды. Төлем тікелей келісіледі.',
  coffee: 'Кофе бөлшек бағамен сатылады және бонустармен төленбейді.', city: 'Қала', astana: 'Астана', almaty: 'Алматы',
  comment: 'Пікір / жеткізу', placeholder: 'Тапсырыс пен жеткізуге қатысты тілектеріңіз', bonus: 'Бонустарды пайдаланғым келеді — соманы менеджермен келісемін',
  sending: 'Жіберілуде…', send: 'Өтінімді жіберу', empty: 'Өтінім жіберу үшін себетке тауар қосыңыз.',
  success: 'Өтінім жіберілді. Менеджер тапсырыс пен төлемді келісу үшін хабарласады.',
  whatsappMessage: id => `Сәлеметсіз бе! Менің Sketo өтінімім № ${id}. Тапсырысты келіскім келеді.`,
 },
};

const orderErrors: Record<string, {en: string; kz: string}> = {
 'Войдите в личный кабинет.': {en:'Sign in to your account.',kz:'Жеке кабинетке кіріңіз.'},
 'Выберите город.': {en:'Select a city.',kz:'Қаланы таңдаңыз.'},
 'Комментарий слишком длинный.': {en:'Your comment is too long.',kz:'Пікір тым ұзын.'},
 'Проверьте состав корзины.': {en:'Check the items in your basket.',kz:'Себеттегі тауарларды тексеріңіз.'},
 'Заполните контактные данные в профиле.': {en:'Complete your contact details in your profile.',kz:'Профильдегі байланыс деректерін толтырыңыз.'},
 'Не удалось выполнить операцию. Обновите страницу и проверьте результат перед повтором.': {en:'Could not send your request. Refresh the page and check the result before trying again.',kz:'Өтінімді жіберу мүмкін болмады. Қайталаудан бұрын бетті жаңартып, нәтижені тексеріңіз.'},
 'Сначала подайте заявку на подключение программы.': {en:'Apply for partner access first.',kz:'Алдымен серіктестік бағдарламаға қосылуға өтінім беріңіз.'},
 'Программа доступна после подтверждения менеджером.': {en:'Partner ordering is available after a manager approves your access.',kz:'Серіктестік тапсырыс менеджер рұқсат бергеннен кейін қолжетімді болады.'},
 'Не удалось загрузить условия заказа. Свяжитесь с менеджером.': {en:'Could not load the order terms. Contact the manager.',kz:'Тапсырыс шарттарын жүктеу мүмкін болмады. Менеджерге хабарласыңыз.'},
 'Выберите цвет аксессуара.': {en:'Select an accessory colour.',kz:'Аксессуардың түсін таңдаңыз.'},
 'Выбранный объём недоступен.': {en:'The selected size is unavailable.',kz:'Таңдалған көлем қолжетімсіз.'},
 'Слишком большая сумма заказа.': {en:'The order total is too high.',kz:'Тапсырыс сомасы тым үлкен.'},
 'Заполните обязательные поля.': {en:'Complete the required fields.',kz:'Міндетті өрістерді толтырыңыз.'},
};
export function translateOrderError(message: string, language: Language): string {
 if (language === 'ru') return message;
 const exact = orderErrors[message];
 if (exact) return exact[language];
 const unavailable = /^Позиция (.+) недоступна\.(?: Обновите корзину\.)?$/.exec(message);
 if (unavailable) return language === 'en' ? `Item ${unavailable[1]} is unavailable. Update your basket.` : `${unavailable[1]} тауары қолжетімсіз. Себетті жаңартыңыз.`;
 return language === 'en' ? 'Could not send your request. Please try again.' : 'Өтінімді жіберу мүмкін болмады. Қайталап көріңіз.';
}
