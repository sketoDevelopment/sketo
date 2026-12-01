'use client';
import Link from 'next/link';
import usePersistentLanguage from '../components/usePersistentLanguage';
import styles from './account.module.css';
const copy = {
 ru: {
  intro: 'Кабинет предназначен для B2B-партнёров Sketo. Здесь можно подать заявку на бонусную программу, проверить баланс и оформить партнёрский заказ.',
  assortment: 'Оптовые заказы доступны на оборудование и аксессуары. Кофе продаётся только в розницу и не включается в партнёрские заказы.',
  steps: [
   ['Заполните профиль', 'Укажите имя, телефон, компанию и БИН во вкладке «Мои данные». Эти контакты будут переданы менеджеру вместе с заказом.'],
   ['Подайте заявку', 'Во вкладке «Кабинет партнёра» нажмите «Подать заявку». Менеджер рассмотрит её и подключит программу. Регистрация сама по себе не даёт доступа к бонусам.'],
   ['Получайте бонусы', 'После подтверждённой оплаты оборудования менеджер начисляет бонусы по согласованным условиям. Процент начисления уточняйте у менеджера. 1 бонус = 1 ₸.'],
   ['Соберите заказ', 'Добавьте оборудование и аксессуары в общую корзину, затем перейдите к оформлению из вкладки партнёра. Кофе из смешанной корзины останется для отдельного розничного заказа. Наличие, комплектацию оборудования с ценой «от» и доставку согласуйте с менеджером.'],
   ['Рассчитайте оплату бонусами', 'Нажмите «Проверить цены и бонусы». Система покажет доступный баланс и максимальную сумму списания с учётом участвующих товаров и лимита программы. Укажите сумму бонусов — остаток к оплате появится автоматически. Оплатить весь заказ бонусами нельзя.'],
   ['Отправьте заявку', 'Выберите город и укажите комментарий или пожелания по доставке. Заявка поступит менеджеру, а выбранные бонусы будут зарезервированы. После подтверждения менеджером резерв списывается. Доплату в тенге и отгрузку согласуйте отдельно; подтверждение заявки не означает получение оплаты.'],
   ['Следите за балансом и заявками', '«Доступно» — бонусы, которые можно использовать сейчас; «В резерве» — бонусы в ожидающих заявках; «Общий баланс» включает резерв. До подтверждения заявку можно отменить самостоятельно: резерв освободится. После подтверждения обратитесь к менеджеру. История начислений и списаний находится во вкладке партнёра.'],
  ],
  help: 'Нужна помощь?', contacts: 'Связаться с командой Sketo ↗',
 },
 en: {
  intro: 'This account is for Sketo B2B partners. Apply for the bonus programme, check your balance and place partner orders here.',
  assortment: 'Wholesale orders are available for equipment and accessories. Coffee is sold at retail only and is not included in partner orders.',
  steps: [
   ['Complete your profile', 'Enter your name, phone number, company and business ID in My details. These contacts will be sent to the manager with your order.'],
   ['Apply for the programme', 'Select Apply in the Partner account tab. A manager will review your application and activate membership. Registration alone does not grant access to bonuses.'],
   ['Earn bonuses', 'After equipment payment is confirmed, a manager credits bonuses under the agreed terms. Ask your manager about the earning rate. 1 bonus = 1 ₸.'],
   ['Build your order', 'Add equipment and accessories to the basket, then start checkout from the partner tab. Coffee in a mixed basket stays there for a separate retail order. Confirm availability, equipment configurations priced “from”, and delivery with your manager.'],
   ['Calculate your bonus payment', 'Check prices and bonuses to see your available balance and spending limit for eligible items. Enter the amount of bonuses to use; the remaining payment is calculated automatically. Bonuses cannot cover the entire order.'],
   ['Submit your order', 'Choose a city and add delivery instructions or a comment. The manager receives your request and your selected bonuses are reserved. Approval deducts the reserved bonuses. Arrange the remaining payment in tenge and dispatch separately; order approval does not confirm payment receipt.'],
   ['Track your balance and orders', 'Available means bonuses you can use now; Reserved means bonuses held for pending orders; Total balance includes reservations. You can cancel a pending order to release its reservation. Contact your manager after approval. The partner tab also shows your bonus transaction history.'],
  ],
  help: 'Need help?', contacts: 'Contact the Sketo team ↗',
 },
 kz: {
  intro: 'Бұл кабинет Sketo B2B серіктестеріне арналған. Мұнда бонустық бағдарламаға өтінім беріп, балансты тексеріп, серіктестік тапсырыс жасауға болады.',
  assortment: 'Көтерме тапсырыстар жабдықтар мен аксессуарларға қолжетімді. Кофе тек бөлшек саудада сатылады және серіктестік тапсырыстарға кірмейді.',
  steps: [
   ['Профильді толтырыңыз', '«Менің деректерім» бөлімінде атыңызды, телефон нөмірін, компания атауын және БСН көрсетіңіз. Бұл деректер тапсырыспен бірге менеджерге жіберіледі.'],
   ['Өтінім беріңіз', '«Серіктес кабинеті» бөлімінде «Өтінім беру» батырмасын басыңыз. Менеджер өтінімді қарап, бағдарламаға қосады. Тіркелу бонустарды пайдалануға автоматты түрде құқық бермейді.'],
   ['Бонустар алыңыз', 'Жабдық төлемі расталғаннан кейін менеджер келісілген шарттарға сәйкес бонус есептейді. Есептеу пайызын менеджерден нақтылаңыз. 1 бонус = 1 ₸.'],
   ['Тапсырысты жинаңыз', 'Жабдықтар мен аксессуарларды жалпы себетке қосып, серіктес бөлімінен рәсімдеуге өтіңіз. Аралас себеттегі кофе бөлек бөлшек тапсырыс үшін қалады. Қолжетімділікті, бағасы «бастап» көрсетілген жабдықтың жинақтамасын және жеткізуді менеджермен келісіңіз.'],
   ['Бонустық төлемді есептеңіз', 'Бағалар мен бонустарды тексеріңіз: жүйе қолжетімді балансты және қатысушы тауарлар бойынша шекті соманы көрсетеді. Пайдаланатын бонус сомасын енгізіңіз — қалған төлем автоматты түрде есептеледі. Тапсырысты толықтай бонустармен төлеуге болмайды.'],
   ['Өтінімді жіберіңіз', 'Қаланы таңдап, пікір немесе жеткізу туралы ақпарат қосыңыз. Өтінім менеджерге түседі, ал таңдалған бонустар резервке қойылады. Менеджер растағаннан кейін резерв шегеріледі. Қалған соманы теңгемен төлеуді және жөнелтуді бөлек келісіңіз; өтінімді растау төлемнің алынғанын білдірмейді.'],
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
