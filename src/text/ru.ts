import type { Failure, Kind, GameEvent } from '../sim/model.ts'
import type { Biome, Site } from '../world.ts'

const resources={food:'Продовольствие',wood:'Древесина',stone:'Камень',iron:'Железо',gold:'Золото'}
const buildings:Record<Kind,string>={
  castle:'Замок',farm:'Ферма',sawmill:'Лесопилка',quarry:'Каменоломня',
  mine:'Рудник',market:'Рынок',warehouse:'Склад'
}
const failure:Record<Failure,string>={
  protocol:'Неверная версия команды',sequence:'Эта команда уже обработана',invalid:'Неверное действие',
  occupied:'Место занято',road:'Оставьте дорогу свободной',outside:'Участок за границей города',
  funds:'Не хватает ресурсов',limit:'Достигнут предел построек',fullQueue:'Очередь заполнена',
  busy:'Здание уже улучшается',castleRequired:'Сначала улучшите замок',mineRequired:'Сначала постройте рудник',
  max:'Достигнут высший уровень',invalidName:'Нужно от 2 до 20 букв или цифр. Можно добавить пробел, точку или дефис'
}
const history:Record<GameEvent['type'],string>={queued:'В очереди',completed:'Готово',moved:'Новое место',renamed:'Город переименован'}
const biomes:Record<Biome,string>={forest:'Лес',plain:'Равнина',snow:'Снежное нагорье',desert:'Пустыня',water:'Водоём',mountain:'Горы'}
const landmarks:Record<Site['type'],string>={
  food:'Пшеничные поля',wood:'Лесная делянка',stone:'Залежи камня',gold:'Золотая жила',
  iron:'Железная жила',fort:'Вольная крепость',spire:'Башня истоков'
}
const format=new Intl.NumberFormat('ru-RU',{useGrouping:true})
export const ru={
  locale:'ru-RU',resources,buildings,history,failure,biomes,landmarks,
  number:(n:number)=>format.format(n).replace(/(\d)(\d{3})$/,'$1 $2'),
  hourly:(n:number)=>'+'+format.format(n)+'/ч',
  level:(n:number)=>'Ур. '+n, castleLevel:(n:number)=>'Замок · ур. '+n,
  time(sec:number) {
    sec=Math.max(0,Math.ceil(sec))
    if(sec>=3600) return Math.floor(sec/3600)+' ч '+Math.floor(sec%3600/60)+' мин'
    if(sec>=60) return Math.floor(sec/60)+' мин '+sec%60+' с'
    return sec+' с'
  },
  settings:'Настройки', economy:'Ресурсы', settlement:'Владения',capital:'Столица',
  solo:'Одиночная игра', world:'Карта мира', home:'К городу', zoomIn:'Приблизить',zoomOut:'Отдалить',
  castle:'Замок', map:'Долина Ирвен', minimap:'Перейти в точку на мини-карте', journal:'Летопись',
  start:'Строить',construction:'Строительство',confirm:'Построить',add:'В очередь',upgrade:'Улучшить',
  cost:'Стоимость', placement:'Выберите место на карте',move:'Перенести',cancel:'Отмена',close:'Закрыть',
  available:'Свободный участок',queue:'Очередь строительства',free:'Строители свободны',next:'Следующая',
  backup:'Скачать сохранение',load:'Загрузить из файла',badFile:'Не удалось прочитать сохранение. Проверьте файл и его версию.',
  confirmLoad:'Заменить текущую партию?',restore:'Восстановить',importInfo:'Текущий город будет заменён. Сохраните его копию перед продолжением.',
  moreRecent:'Это сохранение создано в более новой версии. Текущий клиент не будет его изменять.',
  saved:'Прогресс сохранён',save:'Сохранить',rename:'Название города',storage:'Вместимость',hour:'В час',
  local:'Сохранение действует в этом браузере. Доход и стройки за время отсутствия учитываются до 12 часов.',
  recovered:'Прогресс восстановлен из резервной копии',offline:'Прошло в игре',moveDone:'Здание перенесено',
  noSave:'Браузер не разрешил сохранение. Прогресс останется только до закрытия страницы.',
  damaged:'Сохранения повреждены. Исходные данные оставлены в браузере. Изменения временной игры не сохранятся.',
  stale:'Игра открыта в другой вкладке. Здесь изменения приостановлены.',reload:'Обновить',back:'Назад',
  tasks:'Задачи города',goal:'Цель',goals:['Постройте рудник','Улучшите замок','Расширьте склад','Улучшите ферму'],
  done:'Все цели достигнуты',ready:'Завершено',show:'Показать',showNames:'Названия зданий',reduced:'Сократить анимацию',
  controls:'Управление',help:'Тяните карту мышью или пальцем. Колесо и два пальца меняют масштаб. Нажмите здание, чтобы открыть его меню.',
  keys:'Стрелки или WASD — движение. Пробел — к городу. Плюс и минус — масштаб. Esc — назад.',
  noEvents:'Здесь появятся записи о строительстве и развитии города.',localMap:'Объект разведки. В версии 0.1.0 доступен осмотр.',
  site:'Местность', siteType:'Ландшафт', confirmed:'Место выбрано',inQueue:'Уже в очереди',chosen:'Выбор места',
  output:'Производство',perResource:'на каждый ресурс',storageFull:'Склад заполнен',needs:'Требования',
  names:{castle:'Определяет наивысший уровень зданий и даёт доход всех видов.',farm:'Производит продовольствие.',
    sawmill:'Производит древесину.',quarry:'Добывает камень.',mine:'Добывает железо и открывает улучшение замка.',
    warehouse:'Увеличивает вместимость каждого запаса.',market:'Приносит золото с рыночных сборов.'},
  emptyLot:'Пустой участок', quantity:'Построено и заказано', noRoom:'Освободите место переносом зданий',
  noScroll:'Закрыть панель',focus:'Найти в городе',caption:'MEDIEVAL MMO · 0.1.0',playing:'Игровая карта',
  placementKeys:'Стрелками выберите место. Enter подтверждает строительство.',
  saveNow:'Сохранить сейчас',resourceTip:'Ресурсы поступают автоматически. При заполнении склада излишки пропадают.',
  view:'Вид карты',fullscreen:'На весь экран',exitFullscreen:'Выйти из полноэкранного режима',
  fullBlocked:'Полноэкранный режим недоступен',plan:'План города',siteNeutral:'Нейтральный объект',
}
