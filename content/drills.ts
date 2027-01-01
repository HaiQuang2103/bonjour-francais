// ID of parent, stable suffix, task, prompt, accepted answer(s), feedback, optional choices or audio.
const data = `
repet~vn~Dịch sang tiếng Pháp~Anh có thể nhắc lại không?~Pouvez-vous répéter ?|Est-ce que vous pouvez répéter ?|Vous pouvez répéter ?|Tu peux répéter ?|Peux-tu répéter ?~Có thể đảo chủ ngữ, dùng est-ce que hoặc giữ trật tự kể với ngữ điệu hỏi. Vous lịch sự hơn tu.
contact~fr~Dịch sang tiếng Việt~Je note votre numéro.~Tôi ghi lại số của anh|Tôi ghi lại số của chị|Tôi ghi số điện thoại của bạn|Tôi ghi lại số điện thoại của bạn~Votre có thể chỉ một người theo cách lịch sự hoặc nhiều người. Noter ở đây là ghi lại.
boulangerie~spot~Tìm lỗi sai~Chỗ nào cần sửa trong « Je voudrais deux baguette et un café » ?~baguette~Sau deux cần baguettes, có s dù không đọc thành tiếng.~Je/voudrais/baguette/un
rdv~fix~Sửa câu sai~Sửa duy nhất dấu còn thiếu trong « Ou est la poste ? »~Où est la poste ?~Où có dấu hỏi địa điểm, ou không dấu nối hai lựa chọn.
perdu~gap~Nghe điền khuyết~Je cherche mon … gris.~chapeau~Sau mon là danh từ giống đực. Chapeau có nhóm eau đọc như o.~Je cherche mon chapeau gris.
alphabet~dialog~Hoàn thành hội thoại~« Comment ça s’écrit ? » Chọn lời đáp có đánh vần.~M, A, I.~Người nói cần biết từng chữ cái. Ba câu còn lại nói tuổi, địa điểm và giờ.~M, A, I./J’ai vingt ans./À Lyon./À midi.
famille~article~Chọn mạo từ~Chọn mạo từ xác định trong « … parents de Luc arrivent ».~Les~Parents là danh từ số nhiều. Des không phải mạo từ xác định ở đây.~Le/La/Les/Un
pays~prep~Chọn giới từ~Nina habite … Vietnam depuis mars.~au~Le Vietnam là tên nước giống đực bắt đầu bằng phụ âm. À kết hợp với le tạo au.~au/en/à/aux
etre~verb~Chia động từ~Les enfants … dans la cour. (être, présent)~sont~Les enfants có thể thay bằng ils. Dạng être cần điền là sont.
heure~hear~Nghe và chọn~Người nói hẹn gặp lúc mấy giờ?~Bảy giờ kém mười~Sept heures moins dix là 6 giờ 50, khác sept heures dix.~Bảy giờ kém mười/Bảy giờ mười/Bảy giờ rưỡi/Sáu giờ mười~On se voit à sept heures moins dix.
cantine~vn~Dịch sang tiếng Pháp~Tôi muốn một ly nước, làm ơn.~Je voudrais un verre d’eau, s’il vous plaît.|Un verre d’eau, s’il vous plaît.|J’aimerais un verre d’eau, s’il vous plaît.~Un verre là đơn vị chứa, tiếp theo là d’eau. Je voudrais lịch sự khi gọi món.
horaire~fr~Dịch sang tiếng Việt~Si, je peux venir lundi.~Có chứ, tôi có thể đến vào thứ Hai|Có, mình đến được thứ Hai|Có chứ, tôi đến được vào thứ Hai~Si ở đầu câu đáp bác bỏ ý phủ định của người hỏi. Không dịch thành nếu trong ngữ cảnh này.
trajets~spot~Tìm lỗi sai~Chọn từ bị dùng sai trong « Elle va au travail en pied ».~en~Cụm đúng là à pied. Dùng en cho en voiture và en train.~Elle/va/au/en
courses~fix~Sửa câu sai~Sửa dạng động từ trong « Combien coûte les pommes ? ».~Combien coûtent les pommes ?~Les pommes là chủ ngữ số nhiều đứng sau động từ, cần -ent.
weekend~gap~Nghe điền khuyết~Ensuite, nous avons … au bord du lac.~déjeuné~Sau avons cần phân từ. Déjeuner có phân từ déjeuné.~Ensuite, nous avons déjeuné au bord du lac.
metier~dialog~Hoàn thành hội thoại~« Tu fais quoi dans la vie ? » Chọn câu trả lời về nghề nghiệp.~Je suis libraire.~Libraire chỉ người bán sách. Librairie là hiệu sách.~Je suis libraire./Je viens demain./À la maison./Je suis à vélo.
repas~article~Chọn mạo từ~Au petit déjeuner, il boit … lait. (lượng không xác định)~du~Lait giống đực số ít và là một lượng không xác định nên dùng du.~de la/du/des/une
ville~prep~Chọn giới từ~Pour dîner, nous allons … nos voisins.~chez~Chez đứng trước người để chỉ nhà họ. À la đứng trước một số địa điểm.~au/chez/sur/dans
routine~verb~Chia động từ~Vous … à quelle heure ? (se coucher, présent, gồm đại từ)~vous couchez~Vous thứ hai làm đại từ phản thân, coucher chia đuôi -ez.
loisir~hear~Nghe và chọn~Vì sao người nói từ chối đi xem phim?~Phải làm việc~Je dois travailler diễn tả nghĩa vụ. Vendredi là đề xuất thay thế.~Phải làm việc/Hết vé/Bị ốm/Không thích phim~Désolé, je dois travailler ce soir. On peut aller au cinéma vendredi ?
retour~vn~Dịch sang tiếng Pháp~Tôi muốn đổi chiếc váy này.~Je voudrais échanger cette robe.|J’aimerais échanger cette robe.|Je veux échanger cette robe.~Sau voudrais hoặc veux dùng échanger nguyên mẫu. Cette hòa hợp với robe.
consignes~fr~Dịch sang tiếng Việt~Ne les laissez pas dans le couloir.~Đừng để chúng ở hành lang|Đừng để chúng trong hành lang|Đừng bỏ chúng ngoài hành lang~Les là đại từ số nhiều thay cho vật đã nhắc. Ne… pas bao quanh đại từ và động từ.
recette~spot~Tìm lỗi sai~Từ nào thừa trong « Il faut deux verres de du lait » ?~du~Đơn vị đo đi với de lait, không ghép thêm mạo từ bộ phận du.~faut/deux/verres/du
colocation~fix~Sửa câu sai~Sửa duy nhất dạng động từ sai trong « Nous devons partageons les frais ».~Nous devons partager les frais.~Devons đã chia theo chủ ngữ. Động từ thứ hai giữ nguyên mẫu partager.
souvenirs~gap~Nghe điền khuyết~Chaque été, nous … au village.~retournions~Ngữ cảnh thói quen quá khứ. Với nous dùng gốc retourn- và đuôi -ions.~Chaque été, nous retournions au village.
hotel~dialog~Hoàn thành hội thoại~« La chambre est trop bruyante. » Chọn lời đề nghị giải quyết của lễ tân.~Je peux vous proposer une chambre sur cour.~Une chambre sur cour hướng vào sân trong, thường ít tiếng ồn đường phố.~La chambre coûte cent euros./Je peux vous proposer une chambre sur cour./Il habite à Paris./J’ai réservé une table.
culture~article~Chọn mạo từ~Chọn mạo từ xác định đúng khi nói về triển lãm vừa nhắc. « … exposition se termine demain. »~L’~Exposition mở đầu bằng nguyên âm, la rút gọn thành l’.~Le/Une/L’/Les
sante~prep~Chọn giới từ~Elle travaille ici … trois ans et elle y travaille toujours.~depuis~Công việc vẫn tiếp tục ở hiện tại, dùng depuis với khoảng thời gian.~pendant/depuis/il y a/dans
projet~verb~Chia động từ~Vous … moins de déchets. (produire, futur simple)~produirez~Bỏ e cuối của produire và thêm -ez vào gốc produir-.
bureau~hear~Nghe và chọn~Đồng nghiệp muốn bạn làm gì trước tiên?~Đọc lại hồ sơ~Avant de l’envoyer cho biết phải đọc lại trước khi gửi.~Gửi hồ sơ ngay/Đọc lại hồ sơ/Đặt lịch họp/Gọi khách hàng~Peux-tu relire le dossier avant de l’envoyer au client ?
concertation~vn~Dịch sang tiếng Pháp~Tôi đồng ý, miễn là mọi người đều có thể phát biểu.~Je suis d’accord à condition que chacun puisse s’exprimer.|J’accepte à condition que tout le monde puisse prendre la parole.|Je suis d’accord, à condition que tout le monde puisse s’exprimer.~À condition que đi với subjonctif. Chacun và tout le monde đều chia ngôi thứ ba số ít.
budget~fr~Dịch sang tiếng Việt~Grâce à cette réduction, nous avons pu partir.~Nhờ đợt giảm giá này, chúng tôi đã có thể khởi hành|Nhờ mức giảm này, chúng tôi đã có thể đi|Nhờ được giảm giá, chúng tôi đã có thể đi~Grâce à nêu tác động tích cực, avons pu diễn tả điều đã thực hiện được.
distance~spot~Tìm lỗi sai~Trong « Il veut savoir où habites-tu », cụm nào cần đổi trật tự?~habites-tu~Câu gián tiếp dùng où tu habites. Không giữ đảo ngữ của câu hỏi trực tiếp.~Il/veut savoir/où/habites-tu
benevolat~fix~Sửa câu sai~Sửa hòa hợp trong « Après être arrivé, les bénévoles ont ouvert la salle ». Nhóm có cả nam và nữ.~Après être arrivés, les bénévoles ont ouvert la salle.~Với être, phân từ arrivés phải hòa hợp với les bénévoles số nhiều, nhóm hỗn hợp.
nuance~gap~Nghe điền khuyết~Je ne pense pas que ce choix … définitif.~soit~Sự nghi ngờ ở mệnh đề chính đi với subjonctif présent của être.~Je ne pense pas que ce choix soit définitif.
debattre~dialog~Hoàn thành hội thoại~Chọn câu vừa công nhận vừa phản biện sau « Le télétravail fait gagner du temps. »~C’est vrai, mais il peut aussi isoler les salariés.~C’est vrai thừa nhận lợi ích rồi mais đưa ra hạn chế.~Je suis entièrement d’accord./C’est vrai, mais il peut aussi isoler les salariés./Quel temps fait-il ?/Je refuse d’en parler.
livres~article~Chọn mạo từ~Chọn dạng rút gọn trong « Il parle … romans que tu lui as prêtés ».~des~Parler de kết hợp với les romans xác định thành parler des romans.~du/aux/des/de la
eco~prep~Chọn giới từ~On réduit ses dépenses … partageant une voiture.~en~Gérondif dùng en đứng trước participe présent partageant.~à/en/de/pour
science~verb~Chia động từ~Les lettres ont été … par deux personnes. (relire, phân từ)~relues~Phân từ relu trong câu bị động hòa hợp giống cái số nhiều với lettres thành relues.
media~hear~Nghe và chọn~Phương án nào đang được xem xét nhưng chưa được thông qua?~Đổi giờ mở cửa~Envisage biểu thị dự định đang xem xét. Chưa có quyết định cuối cùng.~Đổi giờ mở cửa/Đóng thư viện/Tăng phí/Chuyển địa điểm~La ville envisage de modifier les horaires de la bibliothèque, mais rien n’est encore décidé.
`
export const drills = data
  .trim()
  .split("\n")
  .map((s) => {
    const [parent, suffix, kind, prompt, answer, why, choices, audio] = s.split("~")
    return {
      parent,
      id: parent + "-drill-" + suffix,
      kind,
      prompt,
      answer,
      why,
      options: choices && suffix !== "gap" ? choices.split("/") : undefined,
      sound: suffix === "gap" ? choices : audio,
      skill: ["gap", "hear"].includes(suffix)
        ? "Nghe"
        : suffix === "vn"
          ? "Viết"
          : suffix === "fr"
            ? "Đọc"
            : suffix === "dialog"
              ? "Giao tiếp"
              : "Ngữ pháp",
    }
  })
