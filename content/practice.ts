// Mỗi hàng gồm mã bài, đề viết độc lập, câu hỏi nghe hiểu, đáp án đúng trước và dẫn chứng.
const prompts = `
alphabet~Viết lời chào, tên của bạn và cách đánh vần tên đó cho bạn mới.~Người thứ hai đánh vần tên nào?~Linh/Lan/Liên/Lâm~Bốn chữ L, I, N, H ghép thành Linh.
accents~Viết tin nhắn mời bạn uống trà hoặc cà phê. Chú ý các dấu trên nguyên âm.~Người trả lời thích gì hơn?~Trà/Cà phê/Nước lọc/Sữa~Je préfère le thé nêu lựa chọn trà.
sons~Viết địa chỉ giả định gồm số nhà và tên phố, rồi hỏi địa chỉ của bạn.~Nhà của người nói mang số mấy?~12/2/10/20~Douze là mười hai. Deux mới là hai.
nasal~Viết lời nhận xét ngắn về bánh mì và một đồ uống bạn thích.~Người trả lời thấy bánh mì thế nào?~Rất ngon/Quá cứng/Hơi mặn/Đã cũ~Excellent ở đây thể hiện sự hài lòng cao.
final~Tả chú mèo của bạn bằng hai câu. Dùng petit hoặc grand.~Chú mèo đang làm gì?~Ngủ/Ăn/Chạy/Kêu~Il thay cho le petit chat. Dort là đang ngủ.
liaison~Viết tin nhắn báo rằng các bạn đang cùng đến trường.~Nhóm bạn đến như thế nào?~Cùng nhau/Từng người một/Một mình Mai đến/Không ai đến~Ensemble nghĩa là cùng nhau.
salut~Viết lời chào cô giáo và hỏi thăm sức khỏe. Kết thúc bằng một lời hẹn.~Người thứ hai muốn biết điều gì?~Sức khỏe của người kia/Giờ học/Tên cô giáo/Ngày hẹn~Comment ça va là câu hỏi thăm tình hình.
intro~Viết hai câu giới thiệu bản thân và một câu hỏi tên bạn mới.~Người trả lời tên gì?~Lan/Linh/Jean/Paul~Tên riêng xuất hiện ngay sau Je m’appelle.
numbers~Viết giá bằng chữ cho hai món hàng, một món dưới 20 euro và một món trên 80 euro.~Món hàng giá bao nhiêu?~90 euro/80 euro/70 euro/100 euro~Quatre-vingt-dix là tám mươi cộng mười.
date~Viết ngày sinh của bạn và ngày diễn ra một buổi học tiếp theo.~Hôm nay là thứ mấy?~Thứ Hai/Thứ Ba/Thứ Tư/Chủ nhật~Lundi là thứ Hai.
heure~Nhắn cho bạn giờ bắt đầu và giờ kết thúc buổi học.~Câu trả lời cho biết mấy giờ?~8 giờ 30/8 giờ/9 giờ 30/8 giờ 15~Huit heures cộng et demie là tám giờ rưỡi.
couleurs~Tả màu chiếc túi và trang phục của bạn, nêu màu bạn thích nhất.~Màu nào được chọn?~Xanh dương/Xanh lá/Đỏ/Trắng~Le bleu là màu xanh dương.
famille~Viết chú thích cho ảnh gia đình. Giới thiệu ít nhất hai thành viên.~Người phụ nữ là ai đối với người trả lời?~Chị hoặc em gái/Mẹ/Dì/Bạn học~Ma sœur chỉ chị gái hoặc em gái.
pays~Viết về quốc tịch, đất nước và thành phố bạn đang sống.~Người thứ hai hiện sống ở đâu?~Việt Nam/Pháp/Canada/Nhật Bản~Non phủ nhận việc ở Pháp, sau đó người nói nêu au Vietnam.
objets~Ghi danh sách đồ trong túi của bạn thành hai câu có c’est hoặc ce sont.~Vật được giới thiệu là gì?~Một cây bút mực/Một chiếc túi/Một quyển sách/Một chìa khóa~Un stylo là bút mực.
pronoms~Viết một câu về bạn, một câu về bạn thân và một câu về cả hai. Dùng ba đại từ khác nhau.~Địa danh nào được nhắc tới?~Paris/Lyon/Nice/Lille~Cụm de Paris hỏi người đối diện có đến từ Paris không.
genre~Viết ba câu nhận diện đồ vật bằng un hoặc une, dùng cả hai giống.~Tòa nhà thực ra là gì?~Bảo tàng/Nhà ở/Trường học/Khách sạn~Non bác bỏ maison, sau đó người nói xác nhận un musée.
articles~Viết về một chiếc xe đạp mới, sau đó cho biết bạn để nó ở đâu.~Chiếc xe đạp ở đâu?~Trong sân/Trong bếp/Trong phòng khách/Ngoài phố~Dans la cour nghĩa là trong sân.
etre~Viết tên, tuổi và trạng thái hiện tại của một nhân vật bạn tự chọn.~Người trả lời bao nhiêu tuổi?~20/12/22/30~Vingt ans là hai mươi tuổi.
phrase~Viết ba câu đơn về sở thích âm nhạc và người bạn hay nghe nhạc cùng.~Người trả lời hay nghe thể loại gì?~Jazz/Nhạc cổ điển/Rock/Pop~Souvent có nghĩa là thường xuyên. Du jazz cho biết thể loại.
etudes~Viết email cho bạn trao đổi sinh viên. Giới thiệu trường, ngành học và giờ học yêu thích.~Nhóm sinh viên học ngành nào?~Luật/Y khoa/Kinh tế/Ngôn ngữ~Le droit chỉ ngành luật trong ngữ cảnh đại học.
logement~Đăng một tin ngắn tìm người ở ghép, miêu tả căn hộ, phòng trống và vị trí.~Căn hộ có mấy phòng ngủ?~Hai/Một/Ba/Bốn~Deux chambres là hai phòng ngủ, không phải tổng số phòng.
repas~Gửi tin nhắn cho bạn Pháp về bữa trưa. Kể món bạn chọn, món không ăn và đồ uống yêu thích.~Người trả lời muốn dùng món nào?~Cơm/Súp/Bánh mì/Táo~Non là lời từ chối súp, sau đó là yêu cầu du riz.
mode~Viết cho bạn về buổi mua sắm. Miêu tả món đồ, màu, cỡ và giá bằng euro.~Người mua chọn cỡ nào?~M/L/S/XL~En taille M nêu cỡ của chiếc váy.
ville~Viết chỉ dẫn từ nhà ga đến nơi bạn ở. Nêu phương tiện và ít nhất hai mốc đường đi.~Người nói định tới ga bằng gì?~Tàu điện ngầm/Xe đạp/Xe buýt/Đi bộ~Prendre le métro là đi tàu điện ngầm.
metier~Viết bài ngắn giới thiệu nghề nghiệp của bạn và một người thân, nêu nơi làm việc.~Ai làm bác sĩ?~Chị hoặc em gái người trả lời/Người hỏi/Bố người hỏi/Người trả lời~Ta sœur là người được hỏi tới và elle thay cho người này.
routine~Viết một trang nhật ký ngắn về ngày đi học điển hình từ khi thức dậy đến lúc đi ngủ.~Người trả lời thức dậy lúc nào?~6 giờ/7 giờ/8 giờ/9 giờ~À six heures là lúc sáu giờ.
loisir~Soạn email mời bạn đi xem phim vào thứ Bảy. Nêu giờ hẹn, địa điểm và hỏi bạn có rảnh không.~Câu trả lời có ý gì?~Không thể tới/Đồng ý đi chơi/Xin đổi địa điểm/Hỏi giá vé~Ne peux pas diễn tả không có khả năng tham gia.
meteo~Viết bưu thiếp kể về thời tiết ở thành phố bạn ở và dự định cho ngày mai.~Người nói dự báo thời tiết thế nào?~Trời đẹp/Mưa to/Rất lạnh/Có tuyết~Il va faire beau là dự báo trời đẹp.
hier~Viết thư cho bạn kể chuyến tham quan hôm qua. Nêu thời điểm, nơi đến, người đi cùng và cảm nghĩ.~Thái độ của người đã tham quan là gì?~Rất thích/Thất vọng/Không quan tâm/Chưa đi thăm~J’ai adoré diễn đạt rất thích một trải nghiệm.
voyage~Gửi email về chuyến tàu gần đây. Kể lúc khởi hành, một sự cố và cách bạn đến nơi.~Người nữ đã khởi hành lúc nào?~Sáng thứ Bảy/Tối thứ Bảy/Sáng Chủ nhật/Chiều thứ Sáu~Samedi chỉ thứ Bảy và matin là buổi sáng.
hotel~Viết thư phàn nàn lịch sự về tiếng ồn trong khách sạn. Nêu bạn đang làm gì khi sự cố xảy ra.~Điều gì làm gián đoạn giấc ngủ?~Điện thoại reo/Chuông cửa reo/Tiếng xe ngoài phố/Nhân viên gõ cửa~Le téléphone là chủ ngữ của a sonné.
resto~Gửi email đặt bàn cho một dịp sinh nhật. Nêu thời gian, số người và hai yêu cầu đặc biệt.~Khách muốn nhân viên mang gì?~Hóa đơn/Thực đơn/Nước/Bánh sinh nhật~L’addition là hóa đơn khi kết thúc bữa ăn.
sante~Viết tin nhắn xin đổi hẹn. Giải thích tình trạng sức khỏe, thời điểm bắt đầu và đề xuất lịch khác.~Triệu chứng bắt đầu khi nào?~Từ thứ Hai/Từ tháng trước/Hôm nay/Từ thứ Sáu~Depuis lundi diễn tả tình trạng kéo dài từ thứ Hai.
bureau~Viết email báo tiến độ cho đồng nghiệp. Nêu tài liệu đã gửi và một người cần liên hệ lại.~Người trả lời đã liên lạc với Léa bằng cách nào?~Viết cho cô ấy/Gọi điện/Gặp trực tiếp/Chưa làm gì~Je lui ai écrit có lui thay cho à Léa.
web~Đăng nhận xét về một khóa học trực tuyến. Nêu tần suất học, ưu điểm và một điều cần cải thiện.~Mỗi ngày người nói xem bao nhiêu video?~Hai/Ba/Một/Năm~Deux par jour có nghĩa là hai mỗi ngày.
sport~Viết cho huấn luyện viên về tiến bộ so với năm ngoái và mục tiêu sắp tới.~Người trả lời đánh giá đội mình thế nào?~Đã tốt hơn/Đã yếu hơn/Vẫn như trước/Sắp giải tán~Meilleure là dạng so sánh hơn của bonne.
culture~Viết thư mời một người bạn đến triển lãm. Nêu chủ đề, giờ mở cửa và cách tìm phòng trưng bày.~Phòng cần tìm nằm gần đâu?~Nhà hát/Ga tàu/Công viên/Trường học~Près du théâtre nghĩa là gần nhà hát.
projet~Viết kế hoạch của lớp cho một tháng giảm rác. Nêu ba việc sẽ làm và cách theo dõi kết quả.~Nhóm dự định làm gì nhiều hơn?~Tái chế/Mua đồ mới/Lái xe/Dùng nhựa~Recyclerons là tương lai của recycler, davantage là nhiều hơn.
relations~Viết thư xin lỗi vì đã không trả lời tin nhắn. Kể thay đổi trong lịch làm việc và đề nghị gặp lại.~Vì sao người kia chưa trả lời?~Đang làm việc/Đang ngủ/Mất điện thoại/Đang lái xe~Être en train de travailler nêu hoạt động đang diễn ra.
experience~Viết bài chia sẻ trên diễn đàn tuyển dụng về một buổi phỏng vấn không như ý. Phân tích nguyên nhân và lời khuyên.~Khi người kể đến, điều gì đã xảy ra?~Tàu đã chạy/Tàu chưa tới/Phỏng vấn đã xong/Họ đã mua vé~Était déjà parti cho biết tàu đi trước lúc người kể đến.
orientation~Viết thư cho một người bạn đang chọn nghề. So sánh học nghề với đại học, rồi giải thích bạn sẽ chọn gì nếu ở vị trí của bạn ấy.~Nếu được chọn, người trả lời muốn học gì?~Tin học/Y khoa/Âm nhạc/Ngôn ngữ~En informatique chỉ lĩnh vực công nghệ thông tin.
societe~Gửi thư cho hội dân cư đề xuất hỗ trợ các gia đình mới chuyển đến. Nêu lý do, cách tổ chức và khó khăn dự kiến.~Ai được kêu gọi nỗ lực?~Mỗi người/Chỉ các gia đình/Chỉ chính quyền/Chỉ giáo viên~Chacun nhấn mạnh trách nhiệm của từng người.
media~Viết bài tường thuật một thông báo của địa phương và phản ứng của người dân. Phân biệt thông tin được công bố với ý kiến của bạn.~Tòa thị chính thông báo việc gì?~Đường sẽ đóng/Đường đã mở/Xây thêm trường/Hủy chuyến tàu~Serait fermée là tương lai nhìn từ một mốc quá khứ.
science~Viết bài bình luận về độ tin cậy của một ứng dụng công nghệ. Giải thích dữ liệu được thu thập, kiểm tra và sử dụng thế nào.~Có bao nhiêu nhóm đã kiểm tra dữ liệu?~Hai nhóm/Một nhóm/Ba nhóm/Chưa nhóm nào~Par deux équipes xác định tác nhân của câu bị động.
eco~Viết bài thuyết phục đồng nghiệp thay đổi phương tiện đi làm. Nêu lợi ích, hạn chế và một biện pháp cụ thể.~Giải pháp giảm ô nhiễm nào được đưa ra?~Đi xe buýt/Trồng cây/Tái chế/Đi bộ~En prenant le bus diễn đạt cách thực hiện.
livres~Viết bài giới thiệu tiểu thuyết cho câu lạc bộ đọc sách, phân tích một nhân vật và lý do bạn muốn giới thiệu cuốn sách.~Người nói có cuốn sách bằng cách nào?~Được người đối diện tặng/Mượn ở trường/Tự mua/Nhặt được~Tu m’as offert nghĩa là bạn đã tặng tôi.
prevent~Viết thư đề xuất một buổi sinh hoạt về giấc ngủ cho học sinh. Trình bày mục tiêu, hoạt động và cách thu nhận phản hồi.~Buổi thực hành nhằm mục đích gì?~Giúp hiểu vai trò giấc ngủ/Dạy thể thao/Thi kiến thức/Đào tạo giáo viên~Pour que giới thiệu mục đích, le rôle du sommeil là vai trò của giấc ngủ.
debattre~Trình bày quan điểm về làm việc từ xa trên diễn đàn công ty. Nêu lợi ích, thừa nhận một bất lợi và đề xuất giải pháp.~Người trả lời nghĩ sao về làm việc từ xa?~Ủng hộ nhưng nhớ giao tiếp/Hoàn toàn phản đối/Chưa quyết định/Chỉ ủng hộ làm tại văn phòng~Oui thể hiện đồng ý, même si đưa ra điều còn băn khoăn.
avis~Viết bài đăng diễn đàn về hạn chế xe cá nhân ở trung tâm, nêu hai lý do, một phản biện và kết luận của riêng bạn.~Điều gì được người nói xem là ưu tiên?~Cải thiện giao thông công cộng/Cấm xe ngay lập tức/Xây bãi đỗ xe/Tăng thuế~Surtout nhấn mạnh việc quan trọng hơn cả là améliorer les transports publics.
`
import { extra } from "./expansion"
export const practice: Record<string, string[]> = Object.fromEntries(
  [prompts.trim(), ...extra.map((x) => x.prompts)]
    .join("\n")
    .trim()
    .split("\n")
    .map((row) => {
      const [id, ...v] = row.split("~")
      return [id, v]
    }),
)
import { samples } from "./samples"
import { b1Samples } from "./samples-b1"
export const models: Record<string, string> = {
  ...Object.fromEntries(extra.map((x) => [x.id, x.model])),
  ...samples,
  ...b1Samples,
  alphabet: "Bonjour, je m’appelle Lan. Mon prénom s’écrit L, A, N. Et vous ?",
  intro: "Bonjour, je m’appelle Mai. J’habite à Hanoï avec ma famille. Et toi, comment tu t’appelles ?",
  famille: "Voici ma famille. Mon père est à gauche et ma mère est à droite. Ma sœur est devant moi.",
  etudes:
    "Salut Alice, je suis étudiant à Lyon. J’étudie le droit à l’université. Le matin, je vais en cours avec mes amis. Mon cours préféré commence à dix heures. Après le déjeuner, je travaille à la bibliothèque. Et toi, tu étudies quoi ? À bientôt, Minh.",
  loisir:
    "Salut Zoé, tu es libre samedi soir ? Je voudrais voir un film français au cinéma du quartier. On peut se retrouver devant la gare à dix-huit heures et manger ensemble avant le film. Tu veux venir avec moi ? À bientôt, Lan.",
  voyage:
    "Salut Jules, samedi dernier, je suis partie de Lyon à sept heures pour passer le week-end à Paris. Le train était confortable, mais il est resté une heure en gare à cause d’un problème technique. J’ai donc appelé ma sœur pour la prévenir. Finalement, je suis arrivée vers onze heures et nous avons déjeuné ensemble près de la Seine. Et toi, comment vas-tu ? Bises, Léa.",
  hotel:
    "Madame, Monsieur, je vous écris au sujet de mon séjour dans votre hôtel. Samedi soir, je dormais quand une fête a commencé dans la chambre voisine. J’ai appelé la réception à deux reprises, mais personne n’a répondu. La musique a continué jusqu’à trois heures du matin. Pourriez-vous me proposer une solution pour la deuxième nuit, par exemple une chambre à un autre étage ? Merci par avance. Cordialement, Paul Martin.",
  avis: "À mon avis, il faudrait limiter la circulation des voitures dans le centre de notre ville, à condition de proposer des solutions aux personnes qui habitent loin.\n\nD’abord, les rues seraient plus sûres pour les enfants. Près de chez moi, les parents doivent parfois marcher sur la route parce que des voitures occupent le trottoir. Si la rue devant l’école était réservée aux piétons le matin, les familles pourraient y circuler tranquillement.\n\nEnsuite, un centre moins bruyant donnerait envie aux habitants de passer davantage de temps dehors. On pourrait installer des bancs et organiser un marché le dimanche.\n\nCependant, je comprends les commerçants qui craignent de perdre des clients. Tout le monde ne peut pas porter ses achats dans le bus. La mairie pourrait donc créer des zones de livraison et proposer des navettes gratuites depuis les parkings situés à l’entrée de la ville.\n\nJe propose de tester cette mesure pendant trois mois, puis de demander aux habitants et aux commerçants ce qu’ils en pensent avant de prendre une décision définitive.",
}
