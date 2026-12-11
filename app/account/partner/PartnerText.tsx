"use client";
import usePersistentLanguage from '@/app/components/usePersistentLanguage';
const translations: Record<string, { en: string; kz: string }> = {
 "← Назад": {en:"← Previous",kz:"← Артқа"},
 "Далее →": {en:"Next →",kz:"Келесі →"},
 "На согласовании с менеджером": {en:"Being discussed with the manager",kz:"Менеджермен келісілуде"},
 "Отправьте заявку и согласуйте цены, оплату и использование бонусов с менеджером в WhatsApp. Возвращаться на сайт для подтверждения не нужно.": {en:"Submit your request and agree prices, payment and bonus use with your manager on WhatsApp. No further confirmation on the website is needed.",kz:"Өтінім жіберіп, бағаны, төлемді және бонус қолдануды менеджермен WhatsApp-та келісіңіз. Сайтта қайта растау қажет емес."},
 "Ожидает вашего согласования": {en:"Awaiting your approval",kz:"Сіздің келісіміңізді күтуде"},
 "Цена уточняется": {en:"Price to be confirmed",kz:"Баға нақтылануда"},
 "Известная часть суммы:": {en:"Priced items:",kz:"Бағасы белгілі тауарлар:"},
 "После согласования": {en:"After agreement",kz:"Келісілгеннен кейін"},
 "Подтвердить изменения и заказ": {en:"Accept changes and confirm order",kz:"Өзгерістер мен тапсырысты растау"},
 "Использовать бонусы, ₸": {en:"Use bonuses, ₸",kz:"Бонустарды пайдалану, ₸"},
 "Можно использовать до": {en:"You can use up to",kz:"Пайдалануға болатын шек"},
 "Подтверждая заказ, вы соглашаетесь с обновлёнными ценами и составом. Выбранные бонусы будут списаны.": {en:"By confirming you accept the updated items and prices. Your selected bonuses will be deducted.",kz:"Растау арқылы жаңартылған құрам мен бағаларға келісесіз. Таңдалған бонустар шегеріледі."},

  "Бонусы временно недоступны. Вы можете отправить заказ без списания бонусов.": { en: "Bonuses are temporarily unavailable. You can submit an order without using bonuses.", kz: "Бонустар уақытша қолжетімсіз. Бонустарды қолданбай тапсырыс жібере аласыз." },
  "Бонусная программа Sketo": {
    "en": "Sketo bonus programme",
    "kz": "Sketo бонустық бағдарламасы"
  },
  "Укажите данные компании в профиле и подайте заявку. Доступ к программе открывает менеджер.": {
    "en": "Complete your company details in your profile and apply. A manager approves access.",
    "kz": "Профильде компания деректерін толтырып, өтінім беріңіз. Бағдарламаға қатысуды менеджер растайды."
  },
  "Подать заявку": {
    "en": "Apply",
    "kz": "Өтінім беру"
  },
  "Статус участия:": {
    "en": "Membership status:",
    "kz": "Қатысу мәртебесі:"
  },
  "Доступно": {
    "en": "Available",
    "kz": "Қолжетімді"
  },
  "В резерве": {
    "en": "Reserved",
    "kz": "Резервте"
  },
  "Общий баланс": {
    "en": "Total balance",
    "kz": "Жалпы баланс"
  },
  "Бонусами можно оплатить до": {
    "en": "Use bonuses to pay up to",
    "kz": "Бонустармен қатысушы тауарлар құнының"
  },
  "% стоимости участвующих товаров. Остаток оплачивается в тенге после согласования с менеджером. 1 бонус = 1 ₸.": {
    "en": "% of eligible items. Pay the remainder in tenge after confirming with your manager. 1 bonus = 1 ₸.",
    "kz": "%-ына дейін төлеуге болады. Қалған сома менеджермен келісілгеннен кейін теңгемен төленеді. 1 бонус = 1 ₸."
  },
  "При подаче заявки бонусы резервируются, при подтверждении списываются. Отмена заявки освобождает резерв.": {
    "en": "Bonuses are reserved when you apply and deducted upon confirmation. Cancelling releases the reserved amount.",
    "kz": "Өтінім берілгенде бонустар резервке қойылып, расталғанда шегеріледі. Өтінімнен бас тартқанда резерв босатылады."
  },
  "Оформить заказ из корзины ↗": {
    "en": "Order from basket ↗",
    "kz": "Себеттен тапсырыс беру ↗"
  },
  "Оформление бонусных заявок станет доступно после подтверждения участия и запуска программы.": {
    "en": "Bonus orders become available once your membership is approved and the programme is enabled.",
    "kz": "Бонустық тапсырыстар қатысу расталып, бағдарлама іске қосылғаннан кейін қолжетімді болады."
  },
  "Заявки": {
    "en": "Orders",
    "kz": "Өтінімдер"
  },
  "Заявок пока нет.": {
    "en": "No orders yet.",
    "kz": "Әзірге өтінімдер жоқ."
  },
  "Сумма:": {
    "en": "Total:",
    "kz": "Сома:"
  },
  "Бонусы:": {
    "en": "Bonuses:",
    "kz": "Бонустар:"
  },
  "Доплата:": {
    "en": "Remaining payment:",
    "kz": "Қосымша төлем:"
  },
  "Менеджер:": {
    "en": "Manager:",
    "kz": "Менеджер:"
  },
  "Отменить заявку": {
    "en": "Cancel order",
    "kz": "Өтінімнен бас тарту"
  },
  "История бонусов": {
    "en": "Bonus history",
    "kz": "Бонустар тарихы"
  },
  "Последние 100 операций. Резерв не уменьшает общий баланс.": {
    "en": "Latest 100 transactions. Reservations do not reduce the total balance.",
    "kz": "Соңғы 100 операция. Резерв жалпы балансты азайтпайды."
  },
  "Дата": {
    "en": "Date",
    "kz": "Күні"
  },
  "Операция": {
    "en": "Transaction",
    "kz": "Операция"
  },
  "Баланс": {
    "en": "Balance",
    "kz": "Баланс"
  },
  "Резерв": {
    "en": "Reserved",
    "kz": "Резерв"
  },
  "На рассмотрении": {
    "en": "Under review",
    "kz": "Қарастырылуда"
  },
  "Подключён": {
    "en": "Approved",
    "kz": "Қосылды"
  },
  "Отклонено": {
    "en": "Rejected",
    "kz": "Қабылданбады"
  },
  "Приостановлено": {
    "en": "Suspended",
    "kz": "Тоқтатылды"
  },
  "Подтверждён": {
    "en": "Confirmed",
    "kz": "Расталды"
  },
  "Отменён": {
    "en": "Cancelled",
    "kz": "Бас тартылды"
  },
  "Возвращён": {
    "en": "Refunded",
    "kz": "Қайтарылды"
  },
  "Сохранение…": {
    "en": "Saving…",
    "kz": "Сақталуда…"
  },
  "Обновить страницу": {
    "en": "Refresh page",
    "kz": "Бетті жаңарту"
  },
  "Заявка передана менеджеру.": {
    "en": "Your application has been sent to the manager.",
    "kz": "Өтінім менеджерге жіберілді."
  },
  "Заявка отменена, резерв освобождён.": {
    "en": "Order cancelled; reserved bonuses released.",
    "kz": "Өтінім жойылып, резерв босатылды."
  },
  "Сохраните в профиле данные компании, БИН и контактный телефон.": {
    "en": "Save your company details, business ID and phone number in your profile.",
    "kz": "Профильде компания деректерін, БСН және телефон нөмірін сақтаңыз."
  },
  "Не удалось выполнить операцию. Обновите страницу и проверьте результат перед повтором.": {
    "en": "Unable to complete the action. Refresh and check the result before trying again.",
    "kz": "Операция орындалмады. Қайталаудан бұрын бетті жаңартып, нәтижені тексеріңіз."
  },
  "Заявка не найдена.": {
    "en": "Order not found.",
    "kz": "Өтінім табылмады."
  },
  "Свяжитесь с менеджером для отмены подтверждённого заказа.": {
    "en": "Contact your manager to cancel a confirmed order.",
    "kz": "Расталған тапсырыстан бас тарту үшін менеджерге хабарласыңыз."
  },
  "Заявка на подключение программы": {
    "en": "Programme application",
    "kz": "Бағдарламаға қосылу өтінімі"
  },
  "Клиент отменил заявку": {
    "en": "Customer cancelled the order",
    "kz": "Клиент өтінімнен бас тартты"
  },
  "Резерв бонусов по заявке": {
    "en": "Bonuses reserved for order",
    "kz": "Өтінім бойынша бонус резерві"
  }
};
export function usePartnerTranslation() {
 const [language] = usePersistentLanguage();
 return (text: string) => language === 'ru' ? text : translations[text]?.[language] ?? text;
}
export default function PartnerText({ children }: { children: string }) {
 const translate = usePartnerTranslation(); return <>{translate(children)}</>;
}

export function PartnerDate({ value }: { value: string | Date }) {
 const [language] = usePersistentLanguage();
 return <>{new Date(value).toLocaleDateString(language === 'kz' ? 'kk-KZ' : language === 'en' ? 'en-GB' : 'ru-RU', {timeZone:'Asia/Almaty'})}</>;
}
export function PartnerCity({ city }: { city: string }) {
 const [language] = usePersistentLanguage();
 return <>{city === 'astana' ? language === 'en' ? 'Astana' : 'Астана' : language === 'en' ? 'Almaty' : 'Алматы'}</>;
}
