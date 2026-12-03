'use client';
import Link from 'next/link';
import usePersistentLanguage from '../components/usePersistentLanguage';
import styles from './account.module.css';
const copy = {
 ru: {
  intro: 'Кабинет предназначен для B2B-партнёров Sketo. Здесь можно подать заявку на бонусную программу, проверить баланс и оформить партнёрский заказ.',
  assortment: 'Оптовые заказы доступны на оборудование и аксессуары. Кофе можно включить в общую заявку по розничной цене, без списания бонусов.',
  steps: [
   ['Заполните профиль', 'Укажите имя, телефон, компанию и БИН во вкладке «Мои данные». Эти контакты будут переданы менеджеру вместе с заказом.'],
   ['Подайте заявку', 'Во вкладке «Кабинет партнёра» нажмите «Подать заявку». Менеджер рассмотрит её и подключит программу. Регистрация сама по себе не даёт доступа к бонусам.'],
   ['Получайте бонусы', 'После подтверждённой оплаты оборудования менеджер начисляет бонусы по согласованным условиям. Процент начисления уточняйте у менеджера. 1 бонус = 1 ₸.'],
   ['Соберите заказ', 'Добавьте оборудование и аксессуары в общую корзину, затем перейдите к оформлению из вкладки партнёра. Кофе включается в эту же заявку по розничной цене. Позиции с ценой по запросу можно отправить без точной суммы. Наличие, комплектацию оборудования с ценой «от» и доставку согласуйте с менеджером.'],
   ['Используйте бонусы по договорённости', 'При отправке заявки отметьте «Хочу использовать бонусы». Менеджер согласует сумму с вами в WhatsApp и внесёт её с учётом баланса и лимита программы. Кофе оплачивается без бонусов; весь заказ бонусами оплатить нельзя.'],
   ['Отправьте заявку', 'Выберите город и добавьте комментарий. Заявка сразу поступит менеджеру, даже если цена некоторых товаров неизвестна. Состав, цены, оплату и доставку согласуйте в WhatsApp. Подтверждать заказ повторно в кабинете не нужно. Принятие заявки не означает получение оплаты и не начисляет новые бонусы.'],
   ['Следите за балансом и заявками', '«Доступно» — бонусы, которые можно использовать сейчас; «В резерве» — бонусы в ожидающих заявках; «Общий баланс» включает резерв. До подтверждения заявку можно отменить самостоятельно: резерв освободится. После подтверждения обратитесь к менеджеру. История начислений и списаний находится во вкладке партнёра.'],
  ],
  help: 'Нужна помощь?', contacts: 'Связаться с командой Sketo ↗',
 },
 en: {
  intro: 'This account is for Sketo B2B partners. Apply for the bonus programme, check your balance and place partner orders here.',
  assortment: 'Wholesale orders are available for equipment and accessories. Coffee can be included in the same request at retail price, without bonus payment.',
  steps: [
   ['Complete your profile', 'Enter your name, phone number, company and business ID in My details. These contacts will be sent to the manager with your order.'],
   ['Apply for the programme', 'Select Apply in the Partner account tab. A manager will review your application and activate membership. Registration alone does not grant access to bonuses.'],
   ['Earn bonuses', 'After equipment payment is confirmed, a manager credits bonuses under the agreed terms. Ask your manager about the earning rate. 1 bonus = 1 ₸.'],
   ['Build your order', 'Add equipment and accessories to the basket, then start checkout from the partner tab. Coffee is included at retail price. Items priced on request can be submitted without a final price. Confirm availability, equipment configurations priced “from”, and delivery with your manager.'],
   ['Agree on bonus payment', 'Tick “I want to use bonuses” when submitting your request. Agree the amount with your manager on WhatsApp; the manager enters it within your balance and the programme limit. Coffee is excluded, and bonuses cannot cover the entire order.'],
   ['Submit your order', 'Choose a city and add a comment. Your request goes directly to the manager, including items priced on request. Agree items, prices, payment and delivery on WhatsApp. No further confirmation in your account is required. Accepting a request does not confirm payment or award new bonuses.'],
   ['Track your balance and orders', 'Available means bonuses you can use now; Reserved means bonuses held for pending orders; Total balance includes reservations. You can cancel a pending order to release its reservation. Contact your manager after approval. The partner tab also shows your bonus transaction history.'],
  ],
  help: 'Need help?', contacts: 'Contact the Sketo team ↗',
 },
 kz: {
  intro: 'Бұл кабинет Sketo B2B серіктестеріне арналған. Мұнда бонустық бағдарламаға өтінім беріп, балансты тексеріп, серіктестік тапсырыс жасауға болады.',
  assortment: 'Көтерме тапсырыстар жабдықтар мен аксессуарларға қолжетімді. Кофені ортақ өтінімге бөлшек бағамен қосуға болады, бонустар қолданылмайды.',
  steps: [
   ['Профильді толтырыңыз', '«Менің деректерім» бөлімінде атыңызды, телефон нөмірін, компания атауын және БСН көрсетіңіз. Бұл деректер тапсырыспен бірге менеджерге жіберіледі.'],
   ['Өтінім беріңіз', '«Серіктес кабинеті» бөлімінде «Өтінім беру» батырмасын басыңыз. Менеджер өтінімді қарап, бағдарламаға қосады. Тіркелу бонустарды пайдалануға автоматты түрде құқық бермейді.'],
   ['Бонустар алыңыз', 'Жабдық төлемі расталғаннан кейін менеджер келісілген шарттарға сәйкес бонус есептейді. Есептеу пайызын менеджерден нақтылаңыз. 1 бонус = 1 ₸.'],
   ['Тапсырысты жинаңыз', 'Жабдықтар мен аксессуарларды жалпы себетке қосып, серіктес бөлімінен рәсімдеуге өтіңіз. Кофе осы өтінімге бөлшек бағамен кіреді. Бағасы сұрау бойынша тауарларды нақты сомасыз жіберуге болады. Қолжетімділікті, бағасы «бастап» көрсетілген жабдықтың жинақтамасын және жеткізуді менеджермен келісіңіз.'],
   ['Бонус төлемін келісіңіз', 'Өтінім жібергенде бонустарды пайдаланғыңыз келетінін белгілеңіз. Соманы менеджермен WhatsApp-та келісіңіз. Менеджер оны баланс пен бағдарлама лимитіне сәйкес енгізеді. Кофеге бонус қолданылмайды; бүкіл тапсырысты бонустармен төлеуге болмайды.'],
   ['Өтінімді жіберіңіз', 'Қаланы таңдап, пікір қосыңыз. Кейбір тауарлардың бағасы белгісіз болса да, өтінім менеджерге бірден түседі. Құрамды, бағаны, төлемді және жеткізуді WhatsApp-та келісіңіз. Кабинетте қайта растау қажет емес. Өтінімді қабылдау төлемнің алынғанын білдірмейді және жаңа бонус есептемейді.'],
   ['Баланс пен өтінімдерді қадағалаңыз', '«Қолжетімді» — қазір пайдалануға болатын бонустар; «Резервте» — қарастырылып жатқан тапсырыстардағы бонустар; «Жалпы баланс» резервті де қамтиды. Расталғанға дейін өтінімнен өзіңіз бас тарта аласыз: резерв босатылады. Расталғаннан кейін менеджерге хабарласыңыз. Бонус операцияларының тарихы серіктес бөлімінде көрсетіледі.'],
  ],
  help: 'Көмек керек пе?', contacts: 'Sketo командасына хабарласу ↗',
 },
};
export function WholesaleNotice() {
 const [language]=usePersistentLanguage();
 return <p className={styles.wholesaleNotice}>{copy[language].assortment}</p>;
}
export default function AccountInformation() {
 const [language]=usePersistentLanguage(); const t=copy[language];
 return <section className={styles.information}><p>{t.intro}</p><WholesaleNotice/><ol>{t.steps.map(([title,body],i)=><li key={i}><span className={styles.stepNumber}>{String(i+1).padStart(2,'0')}</span><div><h2>{title}</h2><p>{body}</p></div></li>)}</ol><p>{t.help} <Link href="/contacts">{t.contacts}</Link></p></section>;
}
