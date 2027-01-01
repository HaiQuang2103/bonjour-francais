// Mỗi dòng gắn từ điển với bài qua ID. Bốn mục theo thứ tự thẻ.
// m/f = danh từ đực/cái đếm được, M/F = dạng không cần số nhiều ở nghĩa này.
const rows = `
alphabet~m Ton prénom est court.=Tên bạn ngắn.~m Quel est votre nom ?=Họ của ông là gì?~m Je connais l’alphabet.=Mình biết bảng chữ cái.~v Pouvez-vous épeler ce mot ?=Anh đánh vần từ này được không?
accents~m Je bois un café.=Tôi uống một ly cà phê.~M Le thé est chaud.=Trà nóng.~f La fête commence.=Buổi lễ bắt đầu.~n Joyeux Noël !=Chúc Giáng sinh vui vẻ!
sons~f La rue est calme.=Phố yên tĩnh.~f La roue tourne.=Bánh xe quay.~p Tout est prêt.=Mọi thứ đã sẵn sàng.~p Tu vas bien ?=Bạn khỏe chứ?
nasal~M Je coupe le pain.=Tôi cắt bánh mì.~a Ce gâteau est bon.=Bánh này ngon.~r Un thé sans sucre, merci.=Cho tôi trà không đường, cảm ơn.~M Le vin est rouge.=Rượu vang màu đỏ.
final~a Mon sac est petit.=Túi của tôi nhỏ.~a Le jardin est grand.=Khu vườn rộng.~m Le bus arrive.=Xe buýt đến.~m Mon chat dort.=Mèo của tôi đang ngủ.
liaison~m Paul est un ami.=Paul là một người bạn.~P Mes amis arrivent.=Các bạn tôi đang đến.~f Je vais à l’école.=Tôi đến trường.~m Le héros est jeune.=Người hùng còn trẻ.
salut~x Bonjour, monsieur !=Chào ông ạ!~x Bonsoir à tous !=Chào buổi tối mọi người!~x Au revoir, Léa !=Tạm biệt Léa!~x À demain, Paul !=Hẹn gặp Paul ngày mai!
intro~x Je m’appelle Minh.=Tôi tên Minh.~x Enchanté, madame !=Rất hân hạnh được gặp bà!~d Comment va Lan ?=Lan khỏe không?~x Moi, ça va, et toi ?=Mình khỏe, còn bạn?
numbers~s Il fait zéro degré.=Trời không độ.~s J’ai dix euros.=Tôi có mười euro.~s Elle a vingt ans.=Cô ấy hai mươi tuổi.~s Il y a cent places.=Có một trăm chỗ.
date~M On part lundi.=Chúng ta đi thứ Hai.~M Il neige en janvier.=Tháng Một có tuyết rơi.~m Un mois passe vite.=Một tháng trôi qua nhanh.~m Quel jour sommes-nous ?=Hôm nay là thứ mấy?
heure~x Il est une heure.=Đã một giờ.~M Je mange à midi.=Tôi ăn lúc trưa.~M Il est minuit.=Đã nửa đêm.~x Il est deux heures et demie.=Bây giờ là hai giờ rưỡi.
couleurs~a Le ciel est bleu.=Bầu trời xanh.~a Sa robe est rouge.=Váy cô ấy màu đỏ.~a Le vélo est vert.=Xe đạp màu xanh lá.~a Mon chat est blanc.=Mèo của tôi màu trắng.
famille~m Mon père travaille.=Bố tôi đi làm.~f Ma mère chante.=Mẹ tôi hát.~f Ma sœur aime lire.=Chị tôi thích đọc sách.~m Mon frère est là.=Anh tôi ở đây.
pays~n La France est en Europe.=Pháp ở châu Âu.~n Le Vietnam est en Asie.=Việt Nam ở châu Á.~a C’est un film français.=Đây là một bộ phim Pháp.~a Lan est vietnamienne.=Lan là người Việt Nam.
objets~m Voici mon stylo.=Đây là bút của tôi.~f Où est la clé ?=Chìa khóa ở đâu?~m Le sac est lourd.=Cái túi nặng.~m Je lis un livre.=Tôi đọc một cuốn sách.
pronoms~p Nous sommes ici.=Chúng tôi ở đây.~p Vous parlez français ?=Anh nói tiếng Pháp à?~p Elle habite à Paris.=Cô ấy sống ở Paris.~p Ils sont amis.=Họ là bạn của nhau.
genre~m Le musée est ouvert.=Bảo tàng đang mở cửa.~f J’habite dans une maison.=Tôi sống trong một ngôi nhà.~f La table est ronde.=Bàn hình tròn.~m Il y a un problème.=Có một vấn đề.
articles~m Je prends mon vélo.=Tôi lấy xe đạp của mình.~f Voici une photo de Mai.=Đây là bức ảnh của Mai.~f La porte est fermée.=Cửa đang đóng.~f Ouvre la fenêtre !=Mở cửa sổ ra!
etre~v Je veux être médecin.=Tôi muốn làm bác sĩ.~v Je voudrais avoir un chat.=Tôi muốn có một con mèo.~x Le bébé a un an.=Em bé một tuổi.~a Je suis fatigué.=Tôi mệt.
phrase~v On peut aimer deux pays.=Ta có thể yêu hai đất nước.~F J’aime la musique.=Tôi thích âm nhạc.~v Tu peux parler maintenant.=Bạn có thể nói bây giờ.~v Je veux écouter la radio.=Tôi muốn nghe đài.
etudes~m Le cours finit à midi.=Buổi học kết thúc lúc trưa.~m Cet étudiant vient de Hué.=Sinh viên này đến từ Huế.~f La bibliothèque est au centre.=Thư viện nằm ở trung tâm.~v Je vais étudier le droit.=Tôi sẽ học luật.
logement~f Ma chambre est petite.=Phòng ngủ của tôi nhỏ.~m Le salon donne sur la rue.=Phòng khách nhìn ra đường.~f La cuisine est claire.=Bếp sáng sủa.~m Je cherche un appartement.=Tôi tìm một căn hộ.
repas~M Le riz est prêt.=Cơm đã chín.~F Elle prépare de la soupe.=Cô ấy nấu súp.~F Je bois de l’eau.=Tôi uống nước.~f Tu veux une pomme ?=Bạn muốn ăn một quả táo không?
mode~m J’achète un pull bleu.=Tôi mua một chiếc áo len xanh.~f Cette robe est jolie.=Chiếc váy này đẹp.~P Mes chaussures sont neuves.=Giày của tôi còn mới.~v Je peux choisir la couleur ?=Tôi có thể chọn màu không?
ville~f Voici la gare de Lyon.=Đây là ga Lyon.~m Je rentre du marché.=Tôi đi chợ về.~m Le métro est rapide.=Tàu điện ngầm đi nhanh.~m J’aime ce quartier.=Tôi thích khu phố này.
metier~m Quel est votre métier ?=Nghề của anh là gì?~m Le médecin arrive à dix heures.=Bác sĩ đến lúc mười giờ.~f La vendeuse ouvre la boutique.=Cô bán hàng mở cửa tiệm.~v Je préfère travailler le matin.=Tôi thích làm việc buổi sáng hơn.
routine~v Il faut se lever tôt.=Cần phải dậy sớm.~v Il va se coucher.=Anh ấy chuẩn bị đi ngủ.~m Le matin, je cours.=Buổi sáng tôi chạy bộ.~m On lit le soir.=Buổi tối chúng tôi đọc sách.
loisir~m On va au cinéma ?=Mình đi xem phim nhé?~v Tu veux sortir samedi ?=Bạn muốn đi chơi thứ Bảy không?~v Je vais devoir partir.=Tôi sẽ phải đi.~v J’espère pouvoir venir.=Tôi hy vọng có thể đến.
meteo~v Il va pleuvoir ce soir.=Tối nay trời sẽ mưa.~M Le soleil revient.=Trời lại nắng.~x Il fait froid ce matin.=Sáng nay trời lạnh.~d Tu viens demain ?=Ngày mai bạn đến chứ?
hier~v Nous allons visiter Paris.=Chúng tôi sẽ đi thăm Paris.~d Hier, j’ai vu Marie.=Hôm qua tôi đã gặp Marie.~m Les enfants jouent au parc.=Bọn trẻ chơi trong công viên.~v Il faut tourner à droite.=Cần rẽ phải.
voyage~m Le train entre en gare.=Tàu đang vào ga.~m J’ai perdu mon billet.=Tôi làm mất vé.~v Nous devons partir à six heures.=Chúng tôi phải khởi hành lúc sáu giờ.~v Le bus vient d’arriver.=Xe buýt vừa đến.
hotel~F Appelez la réception.=Hãy gọi lễ tân.~f La nuit a été courte.=Đêm qua thật ngắn.~v J’ai entendu le réveil sonner.=Tôi nghe đồng hồ báo thức reo.~v Je n’arrivais pas à dormir.=Tôi không ngủ được.
resto~m Puis-je voir le menu ?=Tôi có thể xem thực đơn không?~m Le serveur nous conseille un plat.=Nhân viên tư vấn cho chúng tôi một món.~f Pourriez-vous apporter l’addition ?=Anh mang hóa đơn ra giúp được không?~v Je voudrais réserver une table.=Tôi muốn đặt một bàn.
sante~F Cette toux me fatigue.=Cơn ho này khiến tôi mệt.~F Il a de la fièvre depuis hier.=Anh ấy sốt từ hôm qua.~v Elle commence à tousser.=Cô ấy bắt đầu ho.~m Mon rhume a duré trois jours.=Tôi bị cảm ba ngày.
bureau~m Mon collègue est en réunion.=Đồng nghiệp tôi đang họp.~m Je vous envoie le dossier.=Tôi gửi anh hồ sơ.~v Je n’arrive pas à la joindre.=Tôi không liên hệ được với cô ấy.~v Merci de me prévenir à temps.=Cảm ơn bạn đã báo cho tôi kịp thời.
web~m Ce site propose des cours gratuits.=Trang này có các khóa học miễn phí.~x Je paie en ligne.=Tôi thanh toán trực tuyến.~f J’ai regardé ta vidéo.=Tôi đã xem video của bạn.~m Ce réseau social est très utilisé.=Mạng xã hội này được dùng rộng rãi.
sport~f La course commence dans une heure.=Một giờ nữa cuộc đua bắt đầu.~f Notre équipe a gagné.=Đội chúng tôi đã thắng.~m Ce joueur court très vite.=Cầu thủ này chạy rất nhanh.~v Il faut s’entraîner régulièrement.=Cần tập luyện đều đặn.
culture~m Ce film a reçu deux prix.=Phim này nhận hai giải thưởng.~f La salle est complète.=Khán phòng đã kín chỗ.~f L’exposition dure un mois.=Triển lãm kéo dài một tháng.~m On se retrouve devant le théâtre.=Mình gặp nhau trước nhà hát.
projet~P Nous trions les déchets.=Chúng tôi phân loại rác.~v Peut-on recycler ce plastique ?=Có thể tái chế loại nhựa này không?~v Il est temps d’agir.=Đã đến lúc hành động.~f Comment protéger la planète ?=Làm sao để bảo vệ hành tinh?
relations~P Mes voisins sont très discrets.=Hàng xóm của tôi rất ý tứ.~m Merci pour ton message.=Cảm ơn tin nhắn của bạn.~v On peut en discuter demain.=Ngày mai mình có thể bàn việc đó.~m Nous avons gardé le contact.=Chúng tôi vẫn giữ liên lạc.
experience~m L’entretien a duré une heure.=Buổi phỏng vấn kéo dài một tiếng.~m Veuillez excuser mon retard.=Xin thứ lỗi vì tôi đến muộn.~v J’ai failli manquer le train.=Tôi suýt lỡ tàu.~v Elle a pu préparer son entretien.=Cô ấy đã có thể chuẩn bị cho buổi phỏng vấn.
orientation~f Je cherche une formation courte.=Tôi tìm một khóa đào tạo ngắn hạn.~m Ce stage m’a beaucoup appris.=Kỳ thực tập này dạy tôi rất nhiều điều.~m Ce diplôme est reconnu en France.=Văn bằng này được công nhận tại Pháp.~v Je voudrais postuler à ce poste.=Tôi muốn ứng tuyển vị trí này.
societe~F La solidarité renforce nos liens.=Tinh thần tương trợ thắt chặt quan hệ giữa chúng ta.~m Un bénévole accompagne les enfants.=Một tình nguyện viên đi cùng các em nhỏ.~f Notre association cherche un local.=Hội của chúng tôi đang tìm địa điểm.~m Elle a grandi dans un quartier populaire.=Cô ấy lớn lên trong một khu bình dân.
media~F La presse a annoncé la nouvelle.=Báo chí đã đưa tin này.~f Cette source est fiable.=Nguồn này đáng tin cậy.~v La mairie va annoncer sa décision.=Chính quyền thành phố sắp công bố quyết định.~x Le lendemain, la route a rouvert.=Hôm sau con đường được mở lại.
science~F La recherche demande du temps.=Việc nghiên cứu cần thời gian.~f Ils ont testé une nouvelle méthode.=Họ đã thử nghiệm một phương pháp mới.~P Les données sont accessibles à tous.=Ai cũng có thể truy cập dữ liệu.~v Nous allons publier nos résultats.=Chúng tôi sắp công bố kết quả.
eco~m Mon trajet dure une demi-heure.=Tôi mất nửa giờ đi đường.~F La pollution a diminué en ville.=Ô nhiễm trong thành phố đã giảm.~v Nous cherchons à réduire nos dépenses.=Chúng tôi tìm cách cắt giảm chi tiêu.~P Je privilégie les transports en commun.=Tôi ưu tiên phương tiện công cộng.
livres~m Ce roman a changé ma vie.=Tiểu thuyết này đã thay đổi cuộc đời tôi.~m L’auteur a répondu à nos questions.=Tác giả đã trả lời câu hỏi của chúng tôi.~F La lecture m’aide à me détendre.=Đọc sách giúp tôi thư giãn.~m Le personnage principal hésite à partir.=Nhân vật chính do dự chưa muốn đi.
prevent~M Le bruit perturbe mon sommeil.=Tiếng ồn làm gián đoạn giấc ngủ của tôi.~F La prévention est au cœur du projet.=Phòng ngừa là trọng tâm của dự án.~F La santé reste une priorité.=Sức khỏe vẫn là ưu tiên.~v Il est rentré pour se reposer.=Anh ấy về nhà để nghỉ ngơi.
debattre~m Le débat reste ouvert.=Cuộc tranh luận vẫn còn bỏ ngỏ.~m Cette solution présente un avantage.=Giải pháp này có một ưu điểm.~m Le prix est un inconvénient majeur.=Giá cả là một nhược điểm lớn.~d Il pleut, pourtant elle sort.=Trời mưa, vậy mà cô ấy vẫn ra ngoài.
avis~x À mon avis, il faut attendre.=Theo tôi, chúng ta nên chờ.~d Cette idée est cependant coûteuse.=Tuy nhiên, ý tưởng này khá tốn kém.~x Il est tard, je dois donc partir.=Muộn rồi nên tôi phải đi.~m Ton argument me paraît convaincant.=Lý lẽ của bạn có vẻ thuyết phục.
`
const types: Record<string, string> = {
  m: "Danh từ giống đực",
  M: "Danh từ giống đực",
  f: "Danh từ giống cái",
  F: "Danh từ giống cái",
  P: "Danh từ số nhiều",
  n: "Tên riêng",
  x: "Cụm từ / cách nói",
  s: "Số đếm",
  a: "Tính từ",
  p: "Đại từ",
  r: "Giới từ",
  d: "Trạng từ",
  v: "Động từ",
}
import { extra } from "./expansion"
const data: Record<string, string[]> = Object.fromEntries(
  [rows.trim(), ...extra.map((x) => x.examples)]
    .join("\n")
    .trim()
    .split("\n")
    .map((s) => {
      const [key, ...values] = s.split("~")
      return [key, values]
    }),
)
export function exampleFor(id: string, i: number, fr: string) {
  const row = data[id]?.[i]
  if (!row) return {}
  const [example, translation] = row.slice(2).split("=")
  const noun = fr.replace(/^(le |la |les |un |une |l’)/, "")
  const plurals: Record<string, string> = {
    "réseau social": "réseaux sociaux",
    "quartier populaire": "quartiers populaires",
    jeu: "jeux",
  }
  return {
    example,
    translation,
    pos: types[row[0]],
    plural: ["m", "f"].includes(row[0])
      ? "les " + (plurals[noun] || (noun.endsWith("s") ? noun : noun + "s"))
      : undefined,
  }
}
