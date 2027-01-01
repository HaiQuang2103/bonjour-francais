export const mocks: Record<
  string,
  { audio: string[][]; writing: string[]; oral: string[]; minutes: number[] }
> = {
  A1: {
    audio: [
      [
        "Bonjour, c’est Julie. Notre cours de danse est aujourd’hui à dix-sept heures, dans la salle trois. À tout à l’heure !",
        "À quelle heure commence le cours ?",
        "17 h/15 h/13 h/18 h",
        "Dix-sept heures là 17 giờ. Trois là số phòng.",
      ],
      [
        "Bonjour monsieur. Votre commande est prête. Vous pouvez venir chercher vos lunettes demain matin à la boutique.",
        "Que doit venir chercher le client ?",
        "Ses lunettes/Son téléphone/Ses clés/Sa carte",
        "Cụm chercher vos lunettes chỉ món đồ cần nhận là kính.",
      ],
    ],
    writing: [
      "Điền phiếu đăng ký thư viện bằng thông tin giả định. Nom, prénom, date de naissance, nationalité, adresse, téléphone.",
      "Viết ít nhất 40 từ cho bạn Pháp để mời đến nhà chơi. Nêu ngày, giờ, địa chỉ và hoạt động dự kiến.",
    ],
    oral: [
      "Giới thiệu tên, tuổi, nơi ở và sở thích.",
      "Hỏi người đối diện về gia đình, công việc và ngày sinh.",
      "Bạn ở tiệm bánh. Chào người bán, hỏi giá, mua hai món rồi thanh toán.",
    ],
    minutes: [20, 30, 30, 7],
  },
  A2: {
    audio: [
      [
        "Bonjour madame, ici la réception de l’hôtel du Port. Votre chambre ne sera pas libre avant seize heures. Si vous arrivez plus tôt, nous pouvons garder vos bagages gratuitement.",
        "Que propose la réception ?",
        "Garder les valises/Changer de chambre/Payer le taxi/Offrir le déjeuner",
        "Câu cuối có garder vos bagages gratuitement, nhận giữ hành lý miễn phí.",
      ],
      [
        "Salut Karim, je t’appelle au sujet de notre sortie de samedi. Comme il va pleuvoir, on ne fera pas de vélo. J’ai réservé trois places pour la visite du château. On se retrouve à la gare.",
        "Pourquoi le programme change-t-il ?",
        "À cause de la pluie/Le train est annulé/Le château est fermé/Un vélo est cassé",
        "Comme il va pleuvoir nêu nguyên nhân thay đổi lịch.",
      ],
    ],
    writing: [
      "Viết trên diễn đàn về ngày đầu bạn sống ở thành phố mới. Kể hai sự kiện và cảm xúc của bạn, ít nhất 60 từ.",
      "Gửi email cảm ơn bạn đã cho ở nhờ. Mời bạn thăm quê và gợi ý hoạt động, ít nhất 60 từ.",
    ],
    oral: [
      "Giới thiệu bản thân và trả lời về việc học.",
      "Nói liền mạch về một chuyến đi bạn yêu thích, giải thích lý do.",
      "Bạn đến khách sạn nhưng phòng không đúng yêu cầu. Giải thích cho lễ tân và đề nghị đổi phòng.",
    ],
    minutes: [25, 30, 45, 8],
  },
  B1: {
    audio: [
      [
        "Vous écoutez Radio Jardin. Malgré une hausse du nombre de visiteurs, la bibliothèque municipale reste peu fréquentée par les étudiants en semaine. Plusieurs d’entre eux nous ont expliqué que leurs cours finissaient après la fermeture. À partir du mois prochain, la bibliothèque restera donc ouverte jusqu’à vingt et une heures le jeudi. Un bilan sera réalisé en juin.",
        "Quel problème la mesure doit-elle résoudre ?",
        "Des horaires peu adaptés/Un manque de livres/Une baisse générale du public/Le coût des études",
        "Les cours finissaient après la fermeture cho biết sinh viên tan học sau giờ đóng cửa.",
      ],
      [
        "La vente des fruits locaux a progressé depuis l’ouverture du marché couvert. Selon les producteurs, les clients apprécient surtout de pouvoir poser des questions sur les méthodes de culture. Les prix ne sont pas toujours plus bas qu’au supermarché, mais les acheteurs disent mieux comprendre ce qu’ils paient.",
        "Pourquoi les clients apprécient-ils ce marché ?",
        "Ils échangent avec les producteurs./Les prix sont toujours inférieurs./Le stationnement est gratuit./On peut y travailler.",
        "Pouvoir poser des questions cho thấy điểm hấp dẫn là được trao đổi với người trồng.",
      ],
    ],
    writing: [
      "Thành phố muốn cấm xe cá nhân ở gần trường vào giờ cao điểm. Viết thư cho thị trưởng trình bày quan điểm, lập luận, ví dụ và giải pháp khác, ít nhất 160 từ.",
    ],
    oral: [
      "Nói về dự định học tập và nghề nghiệp của bạn.",
      "Đối thoại với quản lý để xin đổi lịch làm việc. Giải thích và thương lượng giải pháp.",
      "Đọc nhận định « Les écoles devraient remplacer les manuels par des tablettes. » Nêu vấn đề, trình bày và bảo vệ quan điểm.",
    ],
    minutes: [25, 45, 45, 15],
  },
}
