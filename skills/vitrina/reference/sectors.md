# Sectors

Product tags say what shape the screens take: a dense back office, a store, a landing page. The sector says what world they belong to: coffee, cars, clinics, gardens. Two stores in different sectors share layouts but not imagery, materials, words or color moves. A screen that only its logo tells apart from another sector's is generic, and the gate scores it so ([gate.md](gate.md), Distinctive).

`discover.mjs` reads the sector from the project's name, description, README, routes, models and image file names, and prints it with the words that point to it. The brief keeps it in `sector` ([discovery.md](discovery.md)). `explore.mjs` adds the sector's recipe affinity to each recipe's score and names the sector note in every build task. Load only the note of the brief's sector.

## Vocabulary

Signals are matched as whole words, in lowercase text without accents; a trailing `*` matches the start of a word. They cover English, Spanish and Portuguese.

| Sector | Note | Signals |
| --- | --- | --- |
| `finance` | [Finance](sectors/finance.md) | invoice*, billing, payment*, payout*, pago, pagos, pagamento*, factura*, fatura*, faturamento, accounting, contabilidad, contabil*, bank, banks, banking, banco, bancos, bancari*, ledger*, expense*, gasto, gastos, despesa*, tax, taxes, impuesto*, imposto*, revenue, dunning, mrr, loan*, prestamo*, emprestimo*, insurance, aseguradora*, poliza*, apolice*, wallet*, fintech, invest, investing, investment*, investor*, inversion*, investimento*, budget*, presupuesto*, orcamento*, credit, credito*, remittance*, remesa* |
| `health` | [Health](sectors/health.md) | clinic*, clinica*, patient*, paciente*, doctor*, medic*, physio*, fisio*, therap*, terap*, healthcare, health care, mental health, public health, health record*, digital health, salud, saude, dental, dentist*, odontolog*, pharma*, farmac*, nurse, nurses, nursing, enfermer*, hospital*, wellness, bienestar, prontuario*, diagnos*, symptom*, sintoma*, prescri*, telemedicin*, psicolog*, psycholog*, nutrition*, nutricion*, nutricao |
| `food-drink` | [Food and drink](sectors/food-drink.md) | coffee*, cafe*, espresso*, roast*, tostador*, tostadero*, torrefa*, restaurant*, bakery, bakeries, panaderia*, padaria*, pasteleria*, wine*, vino, vinos, vinho*, winery, beer*, cerveza*, cerveja*, brewery, breweries, brewing, food*, comida*, grocer*, chef*, kitchen*, cocina*, cozinha*, barista*, tea, teas, bebida*, drink*, pizza*, taco, tacos, catering, gastronom*, sommelier*, cocktail*, coctel* |
| `garden` | [Plants and gardens](sectors/garden.md) | plant, plants, plant nursery, planta, plantas, planting, plantar, plantio, plantacion*, plantacao, garden*, jardin*, jardim*, allotment*, huerto*, huerta*, horta, hortas, horticult*, vivero*, viveiro*, semilla*, semente*, harvest*, cosecha*, colheita*, farm, farms, farmer*, farming, farmland, granja*, fazenda*, cultivo*, flower*, flor, flores, florist*, floristeria*, botanic*, compost*, greenhouse*, invernadero*, irrigat*, riego*, agri*, agro*, orchard* |
| `automotive` | [Automotive](sectors/automotive.md) | car, cars, autos, automo*, vehicle*, vehiculo*, veiculo*, coche, coches, carro, carros, dealer*, concesionari*, concessionari*, mechanic*, mecanic*, garaje*, tyre*, neumatico*, llanta*, pneu, pneus, motorcycle*, motocicleta*, moto, motos, repuesto*, autopeca*, mileage, kilometraje, quilometragem, test drive, used cars |
| `real-estate` | [Real estate](sectors/real-estate.md) | real estate, realty, realtor*, inmobiliari*, imobiliari*, bienes raices, apartment*, apartamento*, rental*, alquiler*, en renta, aluguel*, arriendo*, inquilino*, landlord*, mortgage*, hipoteca*, propiedad*, imovel, imoveis, vivienda*, housing, leasing, condo, condos, condominio* |
| `hr-recruiting` | [Hiring and people](sectors/hr-recruiting.md) | recruit*, reclut*, recrut*, candidate*, candidato*, candidata*, hiring, hire, contratacion*, vacancy, vacancies, vacante*, vaga, vagas, job board, job posting, job openings, empleo*, emprego*, interview*, entrevista*, applicant*, postulante*, talent*, talento*, cv, cvs, payroll*, nomina*, employee*, empleado*, ats, headhunt*, human resources, recursos humanos, hr |
| `education` | [Education](sectors/education.md) | courses, coursework, online course, curso, cursos, student*, estudiant*, aluno*, alumno*, lesson*, leccion*, licao, licoes, aula, aulas, school*, escuela*, escola*, teacher*, profesor*, professor*, tutor, tutors, tutoring, tutorias, learner*, elearning, e-learning, quiz*, exam, exams, examen*, grade, grades, gradebook, calificacion*, universit*, universidad*, universidade*, academ*, enroll*, matricula*, homework, syllabus, classroom*, mooc*, bootcamp* |
| `public-service` | [Public service](sectors/public-service.md) | government*, gobierno*, governo*, council*, ayuntamiento*, municipal*, municipio*, prefeitura*, city hall, citizen*, ciudadan*, cidadao*, cidada, cidadania, permit, permits, tramite*, nonprofit*, non-profit, ong, ongs, ngo, ngos, charity, charities, donat*, donacion*, doacao, doacoes, volunteer*, voluntari*, public service, public services, servicio publico, servicios publicos, servico publico, resident, residents, vecino*, morador*, elections, eleccion*, eleicao*, voting, census, censo |
| `fashion-beauty` | [Fashion and beauty](sectors/fashion-beauty.md) | fashion*, moda, apparel, clothing, ropa, roupa*, garment*, prenda*, salon*, salao, beauty, belleza, beleza, cosmetic*, cosmetico*, skincare, skin care, makeup, maquillaje*, maquiagem, perfum*, hair*, peluqueria*, cabelo*, cabeleireir*, barber*, barbero*, barbearia*, jewel*, joyeria*, joia, joias, sneaker*, shoe*, zapato*, sapato*, vestido*, lookbook*, wardrobe*, manicur* |
| `travel-hospitality` | [Travel and hospitality](sectors/travel-hospitality.md) | hotel*, hostel*, travel*, viaje, viajes, viajero*, viagem, viagens, trip, trips, touris*, turism*, turist*, tours, flight*, vuelo*, voo, voos, huesped*, hospede*, vacation*, vacacion*, itinerar*, resorts, airline*, aerolinea*, cruise*, crucero*, camping*, glamping*, lodge*, inn, hospitality, hospedaje*, hospedagem, alojamiento* |
| `fitness-sport` | [Fitness and sport](sectors/fitness-sport.md) | gym, gyms, gimnasio*, fitness, workout*, entrenamiento*, treino*, entrenador*, personal trainer, athlete*, atleta*, sport, sports, deporte*, deportiv*, esporte*, league*, liga, ligas, marathon*, maraton*, cycling, ciclismo, yoga, pilates, crossfit, swimming, natacion, natacao, futbol*, football, soccer, tennis, tenis, padel, basketball, baloncesto, basquete, calories, calorias, reps |

## Detection

`discover.mjs` scores each sector by where its signals appear: 3 in the project name or description, 2 in the README title, 1 in the README summary, the routes, the model names or the image file names. A signal, and the word it matches, count once per place. The top sector is reported when it scores 3 or more, with its evidence and the runner-up.

- **Runner-up within 2 points**: decide from the description and the main model. Ask only when the two sectors would change the directions and nothing in the project settles it; it counts toward the two questions.
- **Nothing reported**: pick a sector from the vocabulary when the README or the models name the world plainly, or leave `sector` out. Developer tools and general-purpose software have no sector; their product tags carry the directions.

## Recipe affinity

The recipes whose materials suit each sector, and the ones whose signature clashes with it. A fit adds 3 to the recipe's score ([directions.md](directions.md), step 2), more than one product tag, so two products of the same type in different sectors get different runs; an avoid takes 3 away. The sector never excludes a recipe on its own: product tags do that, and a back office in any sector keeps its dense recipes.

| Sector | Fits | Avoid |
| --- | --- | --- |
| `finance` | ledger, prism, manual, nocturne | pop, clay, marquee |
| `health` | clinic, clay, atelier, manual | console, marquee, signal, halo |
| `food-drink` | atelier, poster, gallery, studio | console, halo |
| `garden` | atelier, clay, poster, manual | console, halo, marquee |
| `automotive` | nocturne, signal, gallery, halo | clay, atelier, pop |
| `real-estate` | gallery, atelier, studio, manual | console, pop, signal |
| `hr-recruiting` | harbor, clay, manual, atelier | console, marquee |
| `education` | pop, clay, poster, clinic | console, marquee |
| `public-service` | clinic, manual, ledger | marquee, pop, prism, halo, signal |
| `fashion-beauty` | gallery, studio, atelier, marquee | console, clinic |
| `travel-hospitality` | marquee, atelier, gallery, poster | console |
| `fitness-sport` | signal, poster, halo, pop | studio, manual |

## Sector notes

Each note under `sectors/` has the same six sections, every rule measured:

| Section | Holds |
| --- | --- |
| Imagery | subject, crop ratio, light and background of the project's photos, and the stand-in drawn from the brief's records when there are none |
| Materials | the surfaces and textures, built from the direction's tokens |
| Motifs | the shapes and icons to use, and the ones to avoid |
| Copy | sentence length, words to use and words to avoid, in the brief's locale |
| Palette | moves from the direction's accent: neutral temperature, support tints, what color means in this world |
| Slop | the sector's own clichés; each one is a finding in the critique pass |

Previews load nothing from outside the run folder ([runs.md](runs.md)). Photos come from the project's own assets, copied into the direction folder; without them, the note's stand-in replaces the photo. Never a stock photo URL, an emoji or a gray box with an image icon.

Notes adapt to the direction, never override it. Where a note and a recipe disagree on a value, the recipe's tokens win, and the note's rule applies inside them: a `dark` recipe in `food-drink` keeps its dark surfaces and takes the warm tint on them.
