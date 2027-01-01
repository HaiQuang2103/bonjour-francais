// Chunks in reading order. Keep punctuation on the original text in reading.ts and expansion.ts.
const phrases: Record<string, string> = {
  intro:
    "Bonjour=xin chào|je m’appelle Nina=tôi tên là Nina|Je suis française=tôi là người Pháp (nữ)|J’habite=tôi sống|à Lyon=ở Lyon|avec ma sœur=cùng chị hoặc em gái tôi",
  heure:
    "Salut Mai=chào Mai|Le cours=buổi học|commence=bắt đầu|à neuf heures=lúc chín giờ|On se retrouve=mình gặp nhau|à huit heures et demie=lúc tám giờ rưỡi|devant l’école=trước trường",
  repet:
    "En classe=trong lớp|Léo parle vite=Léo nói nhanh|Mai ne comprend pas=Mai không hiểu (comprendre)|Léo répète=Léo nhắc lại (répéter)|lentement=chậm rãi|Mai dit merci=Mai nói lời cảm ơn",
  contact:
    "Bonjour Luc=chào Luc|voici=đây là|mon nouveau numéro=số điện thoại mới của mình|Tu peux appeler=bạn có thể gọi|après dix-huit heures=sau 18 giờ|Le matin=buổi sáng|je suis en cours=mình đang học|Ana=Ana, tên người viết",
  boulangerie:
    "Boulangerie Rose=tiệm bánh mì Rose|Une baguette=một ổ bánh mì dài|coûte un euro=giá một euro|Un croissant=một chiếc bánh sừng bò|coûte deux euros=giá hai euro|Fermé=đóng cửa|le lundi=vào các ngày thứ Hai",
  rdv: "Rendez-vous=hẹn gặp|samedi=thứ Bảy|à dix heures=lúc mười giờ|devant le musée=trước bảo tàng|Le café=quán cà phê|est derrière le musée=nằm sau bảo tàng|Nous y allons=chúng ta đến đó (y thay cho địa điểm)|après la visite=sau chuyến tham quan",
  perdu:
    "Objets trouvés=đồ thất lạc được tìm thấy|Un chapeau bleu=một chiếc mũ màu xanh dương|et deux sacs noirs=và hai chiếc túi đen|sont à l’accueil=đang ở quầy tiếp đón|Pour les clés=về chỗ chìa khóa|demandez à Paul=hãy hỏi Paul",
  logement:
    "À louer=cho thuê|à Nantes=ở Nantes|un petit appartement=một căn hộ nhỏ|près de la gare=gần nhà ga|Il y a=có|une chambre=một phòng ngủ|et une cuisine=và một bếp|Le loyer=tiền thuê nhà|est de=là (nêu mức tiền)|cinq cents euros=năm trăm euro|par mois=mỗi tháng|Pour une visite=để xem nhà|téléphonez=hãy gọi điện|le matin=vào buổi sáng",
  loisir:
    "Samedi=thứ Bảy|le cinéma=rạp chiếu phim|du quartier=của khu phố|propose=giới thiệu, chiếu|deux films gratuits=hai bộ phim miễn phí|pour les enfants=dành cho trẻ em|Le premier=phim đầu tiên|commence=bắt đầu|à quatorze heures=lúc 14 giờ|Les adultes=người lớn|paient trois euros=trả ba euro (payer)|Il faut réserver=cần đặt trước|sa place=chỗ của mình|avant vendredi=trước thứ Sáu",
  cantine:
    "Le petit déjeuner=bữa sáng|est servi=được phục vụ|de sept à neuf heures=từ bảy đến chín giờ|Une boisson chaude=một đồ uống nóng|et deux tartines=và hai lát bánh mì phết đồ ăn|sont comprises dans le prix=đã tính trong giá|Le jus d’orange=nước cam|coûte deux euros de plus=tốn thêm hai euro",
  horaire:
    "Bonjour Nina=chào Nina|notre rendez-vous=cuộc hẹn của chúng ta|de mardi=vào thứ Ba|est annulé=bị hủy|Je suis libre=mình rảnh|mercredi matin=sáng thứ Tư|ou vendredi=hoặc thứ Sáu|après dix-sept heures=sau 17 giờ|Jeudi=thứ Năm|je travaille=mình làm việc|toute la journée=cả ngày|Écris-moi=hãy viết cho mình (écrire)|avant lundi soir=trước tối thứ Hai",
  trajets:
    "Pour aller à la plage=để đến bãi biển|prenez le bus 4=hãy đi xe buýt số 4|devant la mairie=trước tòa thị chính|Descendez au terminus=xuống ở bến cuối|et continuez à pied=và tiếp tục đi bộ|pendant dix minutes=trong mười phút|Le dimanche=vào các Chủ nhật|le dernier bus=chuyến xe buýt cuối|part à seize heures=khởi hành lúc 16 giờ",
  courses:
    "Aujourd’hui=hôm nay|deux kilos de pommes=hai cân táo|coûtent quatre euros=có giá bốn euro|Les poires=lê|sont à trois euros le kilo=có giá ba euro một cân|Pour trois kilos de poires=khi mua ba cân lê|le vendeur=người bán hàng|offre=tặng (offrir)|un petit sac de pommes=một túi táo nhỏ",
  weekend:
    "Dimanche=Chủ nhật|j’ai pris mon petit déjeuner=tôi đã ăn sáng|au jardin=ở ngoài vườn|Ensuite=sau đó|Paul et moi=Paul và tôi|avons préparé=đã làm (préparer)|un gâteau=một chiếc bánh|pour maman=cho mẹ|Enfin=cuối cùng|nous avons invité=chúng tôi đã mời|nos voisins=hàng xóm của chúng tôi|à prendre le thé=đến uống trà|Il ne reste plus de gâteau=không còn bánh nữa",
  voyage:
    "En raison de travaux=do thi công|le train de quinze heures=chuyến tàu lúc 15 giờ|pour Lille=đi Lille|ne circulera pas=sẽ không chạy|ce dimanche=Chủ nhật này|Un car=một xe khách|partira=sẽ khởi hành (partir)|devant la gare=trước nhà ga|à quatorze heures trente=lúc 14 giờ 30|Les voyageurs=hành khách|peuvent conserver=có thể giữ lại|leur billet=vé của mình|Ceux qui préfèrent=những ai muốn|reporter leur départ=hoãn chuyến đi|doivent contacter=phải liên hệ|le guichet=quầy vé",
  sport:
    "Depuis septembre=từ tháng Chín đến nay|je vais à la piscine=tôi đi đến bể bơi|avec mon frère=cùng anh hoặc em trai tôi|Au début=lúc đầu|je ne pouvais pas=tôi không thể (pouvoir)|nager=bơi|plus de dix minutes=quá mười phút|Maintenant=bây giờ|grâce aux conseils=nhờ những lời khuyên|de notre entraîneuse=của nữ huấn luyện viên của chúng tôi|je peux faire=tôi có thể bơi được|vingt longueurs=hai mươi lượt chiều dài bể|sans pause=không nghỉ|Mon prochain objectif=mục tiêu tiếp theo của tôi|est de participer=là tham gia|à une course=một cuộc đua|en juin=vào tháng Sáu",
  retour:
    "Notre boutique=cửa hàng chúng tôi|accepte les échanges=chấp nhận đổi hàng|pendant quinze jours=trong vòng mười lăm ngày|sur présentation du ticket=khi xuất trình hóa đơn|Les vêtements=quần áo|doivent être propres=phải sạch|et porter leur étiquette=và còn nguyên nhãn|Pour les achats en ligne=đối với hàng mua trực tuyến|envoyez d’abord=trước tiên hãy gửi|une photo du produit=ảnh sản phẩm|au service client=đến bộ phận chăm sóc khách hàng|Vous recevrez ensuite=sau đó bạn sẽ nhận được|les instructions=hướng dẫn|par courriel=qua thư điện tử",
  consignes:
    "Avant de quitter la salle=trước khi rời phòng|rangez les chaises=hãy xếp gọn ghế|et effacez le tableau=và lau bảng|Ne fermez pas les fenêtres=đừng đóng cửa sổ|ce soir=tối nay|car=vì|le peintre=thợ sơn|revient=sẽ quay lại (revenir)|dans dix minutes=mười phút nữa|Déposez la clé=hãy để chìa khóa|dans la boîte=trong hộp|près de la sortie=gần lối ra|et prévenez le gardien=và báo cho người trông coi",
  recette:
    "Pour préparer cette pâte=để chuẩn bị phần bột này|mélangez=hãy trộn|la farine et le sucre=bột mì và đường|Faites fondre le beurre=đun chảy bơ|puis=sau đó|laissez-le refroidir=để bơ nguội (le chỉ bơ)|Ajoutez=thêm vào|les œufs et le beurre froid=trứng và bơ đã nguội|Si la pâte=nếu hỗn hợp bột|est trop épaisse=quá đặc|versez=rót vào|un peu de lait=một ít sữa|Laissez reposer=để bột nghỉ|une demi-heure=nửa tiếng|avant la cuisson=trước khi nướng",
  colocation:
    "Dans notre appartement=trong căn hộ chúng tôi ở|chacun=mỗi người|nettoie sa chambre=dọn phòng của mình|Pour les pièces communes=đối với các phòng dùng chung|nous changeons de responsable=chúng tôi đổi người phụ trách|chaque semaine=mỗi tuần|Cette semaine=tuần này|Léa s’occupe de la cuisine=Léa phụ trách bếp|et moi du salon=còn tôi phụ trách phòng khách|Jules=tên người ở cùng|qui rentre tard=người hay về muộn|fait les courses=đi mua đồ|le samedi=vào thứ Bảy hằng tuần|pour tout le monde=cho mọi người",
  souvenirs:
    "Quand j’étais petite=khi tôi còn nhỏ (người kể là nữ)|je passais mes vacances=tôi thường nghỉ hè hoặc nghỉ lễ|chez mes grands-parents=ở nhà ông bà|Mon grand-père=ông tôi|m’emmenait souvent=thường dẫn tôi đi|au bord de la rivière=đến bên bờ sông|Un jour=một hôm|nous avons trouvé=chúng tôi tìm thấy|une vieille boîte=một chiếc hộp cũ|sous un arbre=dưới một gốc cây|Elle contenait=trong hộp có (elle chỉ boîte)|des photos de ma mère=những bức ảnh của mẹ tôi|à mon âge=khi mẹ bằng tuổi tôi",
  debattre:
    "Lorsque=khi|notre entreprise=công ty chúng tôi|a proposé=đã đề xuất|le télétravail=làm việc từ xa|beaucoup=nhiều người|ont apprécié=đã đánh giá cao|le temps gagné=thời gian tiết kiệm được|sur les trajets=trong việc đi lại|Pourtant=tuy vậy|au bout de six mois=sau sáu tháng|certains collègues=một số đồng nghiệp|se sentaient isolés=cảm thấy bị cô lập|Plutôt que de supprimer=thay vì bãi bỏ|ce dispositif=cơ chế này|la direction=ban giám đốc|a choisi=đã chọn|deux jours de présence commune=hai ngày mọi người cùng có mặt|par semaine=mỗi tuần|Nous pouvons ainsi=nhờ đó chúng tôi có thể|préparer les projets=chuẩn bị các dự án|ensemble=cùng nhau|tout en gardant=mà vẫn giữ được|des moments de calme=những lúc yên tĩnh|pour les tâches individuelles=cho các công việc cá nhân",
  eco: "Dans notre ville=ở thành phố chúng tôi|plusieurs commerçants=một số chủ cửa hàng|craignaient que=lo ngại rằng (craindre)|la fermeture du centre aux voitures=việc cấm ô tô vào trung tâm|ne fasse fuir=sẽ khiến khách bỏ đi (ne sau craindre không mang nghĩa phủ định)|leurs clients=khách của họ|Après trois mois d’essai=sau ba tháng thử nghiệm|les cafés=các quán cà phê|ont accueilli=đã đón tiếp|davantage de familles=nhiều gia đình hơn|mais=nhưng|les magasins de meubles=các cửa hàng nội thất|ont signalé=đã báo cáo|des difficultés de livraison=khó khăn khi giao hàng|La mairie=chính quyền thành phố|envisage donc de réserver=vì vậy đang cân nhắc dành riêng|la matinée=buổi sáng|aux véhicules professionnels=cho xe phục vụ công việc|Avant de prendre=trước khi đưa ra|une décision définitive=quyết định cuối cùng|elle consultera=chính quyền sẽ hỏi ý kiến|les habitants=người dân",
  concertation:
    "La première réunion=cuộc họp đầu tiên|sur la rénovation du square=về việc cải tạo vườn hoa công cộng|a attiré=đã thu hút|surtout=chủ yếu|des retraités=những người đã nghỉ hưu|Les parents=các phụ huynh|ont expliqué=đã giải thích|qu’ils ne pouvaient pas=rằng họ không thể|se libérer=thu xếp thời gian rảnh|à seize heures=lúc 16 giờ|La mairie=chính quyền thành phố|a donc décidé=vì vậy đã quyết định|de proposer une seconde séance=đề xuất một buổi họp thứ hai|en soirée=vào buổi tối|et de publier=và công bố|le compte rendu=biên bản tóm tắt|en ligne=trên mạng|Les personnes absentes=những người vắng mặt|auront ensuite=sau đó sẽ có|une semaine=một tuần|pour faire parvenir=để gửi đến|leurs remarques=ý kiến của mình|Le plan définitif=bản kế hoạch cuối cùng|sera présenté=sẽ được giới thiệu|en septembre=vào tháng Chín",
  budget:
    "L’an dernier=năm ngoái|notre association=hội của chúng tôi|a dépensé=đã chi|plus que prévu=nhiều hơn dự kiến|pour louer des salles=để thuê phòng|Plusieurs membres=một số thành viên|ont suggéré de supprimer=đề nghị bỏ|les ateliers gratuits=các buổi thực hành miễn phí|La trésorière=nữ thủ quỹ|a préféré négocier=đã chọn cách thương lượng|avec une école=với một trường học|qui possède=có, sở hữu (nói về trường)|un grand local vide=một phòng rộng để trống|le samedi=vào thứ Bảy hằng tuần|En échange de son utilisation=đổi lấy việc được sử dụng phòng|nos bénévoles=các tình nguyện viên của hội|organisent désormais=từ nay tổ chức|une activité par mois=mỗi tháng một hoạt động|pour les élèves=cho học sinh|Les ateliers=các buổi thực hành|sont restés gratuits=vẫn miễn phí|mais les bénévoles=nhưng các tình nguyện viên|ont dû revoir=đã phải xem xét lại|leur emploi du temps=lịch làm việc của mình",
  distance:
    "Une participante=một phụ nữ tham dự|nous a demandé=đã hỏi chúng tôi|si la conférence=liệu buổi hội thảo|serait enregistrée=có được ghi lại hay không|Nous lui avons répondu=chúng tôi trả lời chị ấy|que seuls les exposés=rằng chỉ các bài thuyết trình|du matin=buổi sáng|seraient filmés=mới được quay phim|Les discussions=các cuộc thảo luận|de l’après-midi=vào buổi chiều|resteront privées=sẽ được giữ riêng tư|afin que=để cho|chacun puisse parler=mỗi người đều có thể nói|librement=một cách tự do|Plusieurs personnes=một số người|souhaitent aussi savoir=cũng muốn biết|où elles pourront consulter=họ sẽ có thể xem ở đâu|les présentations=các bài trình chiếu|Le lien=đường dẫn|sera envoyé=sẽ được gửi|aux inscrits=cho những người đã đăng ký|après la rencontre=sau buổi gặp mặt|une fois que=một khi|les intervenants=các diễn giả|auront donné leur accord=đã đồng ý (tương lai hoàn thành)",
  benevolat:
    "Après avoir recueilli=sau khi quyên góp được|près de cent livres=gần một trăm cuốn sách|les bénévoles=các tình nguyện viên|ont voulu les offrir=đã muốn tặng chúng (les chỉ sách)|à une école=cho một trường học|La directrice=bà hiệu trưởng|a expliqué=đã giải thích|que les élèves=rằng học sinh|avaient surtout besoin=chủ yếu cần|de dictionnaires=từ điển|et de bandes dessinées=và truyện tranh|Une partie des romans=một phần số tiểu thuyết|a donc été proposée=vì vậy đã được đề nghị tặng|à la maison de retraite voisine=cho viện dưỡng lão gần đó|Les livres=những cuốn sách|en mauvais état=trong tình trạng hư hỏng|ont servi à=đã được dùng cho|un atelier de réparation=một buổi thực hành sửa sách|auquel=mà, ở đây thay cho à cet atelier|six adolescents=sáu thiếu niên|ont participé=đã tham gia",
  nuance:
    "Depuis que=kể từ khi|la cantine=nhà ăn|propose un menu végétarien=đưa ra thực đơn chay|le nombre de repas vendus=số suất ăn bán ra|a augmenté=đã tăng|Certains élèves=một số học sinh|y voient=coi đó là (y chỉ sự việc vừa nêu)|la preuve=bằng chứng|que cette formule=rằng lựa chọn này|plaît à tous=làm hài lòng tất cả mọi người|Je serais plus prudente=tôi sẽ thận trọng hơn (nữ, thức điều kiện)|Les prix=giá cả|ont baissé=đã giảm (baisser)|le même mois=cũng trong tháng ấy|et la pause du déjeuner=và giờ nghỉ trưa|a été prolongée=đã được kéo dài|Avant de tirer une conclusion=trước khi đưa ra kết luận|je propose=tôi đề xuất|de demander aux élèves=hỏi học sinh|ce qui a réellement changé=điều gì thực sự đã thay đổi|leurs habitudes=thói quen của các em",
}
export function glosses(id: string) {
  return (phrases[id] || "")
    .split("|")
    .filter(Boolean)
    .map((pair) => {
      const [fr, vi] = pair.split("=")
      return { fr, vi }
    })
}

// One index per source token. Punctuation standing on its own stays with the preceding chunk.
export function align(id: string, source: string) {
  const entries = glosses(id)
  const ids = entries.flatMap(({ fr }, i) => fr.split(" ").map(() => i))
  let pos = 0
  const indices = source.split(" ").map((w) => (/[\p{L}\p{N}]/u.test(w) ? ids[pos++] : ids[pos - 1]))
  return { entries, indices }
}
