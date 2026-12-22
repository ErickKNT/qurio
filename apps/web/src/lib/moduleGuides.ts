import { SqlTransformDiagramData } from '@/components/molecules/SqlTransformDiagram/SqlTransformDiagram';

export interface WorkedExample {
  title: string;
  sql: string;
  explanation: string;
}

export interface ModuleGuide {
  moduleId: string;
  moduleNumber: number;
  title: string;
  trackTitle: string;
  summary: string;
  executionOrder: string;
  transformDiagram: SqlTransformDiagramData;
  workedExamples: WorkedExample[];
  commonMistakes: string[];
  productionTip: string;
}

export const MODULE_GUIDES: ModuleGuide[] = [
  {
    moduleId: 'a0000000-0000-0000-0000-000000000001',
    moduleNumber: 1,
    title: 'Columnas y expresiones',
    trackTitle: '1. Fundamentos de SQL',
    summary:
      'En una base de datos la información se guarda en tablas, muy parecidas a una hoja de cálculo: cada fila es un registro y cada columna es un dato específico. Con SELECT eliges qué columnas quieres ver, con FROM indicas de qué tabla salen, con AS les pones un nombre claro en el resultado, con operadores matemáticos o ROUND() haces cálculos sin cambiar la tabla original, con || unes textos y con DISTINCT eliminas filas repetidas.',
    executionOrder: 'FROM (elige la tabla) → SELECT (calcula y toma las columnas pedidas) → DISTINCT (deja solo filas sin repetir)',
    transformDiagram: {
      title: 'Elegir columnas y calcular un valor nuevo',
      clauseBadge: 'SELECT · AS · DISTINCT',
      inputs: [
        {
          title: 'articulos',
          accent: 'indigo',
          columns: ['id', 'titulo', 'precio', 'iva_pct'],
          rows: [
            [1, 'Monitor 24"', 200.0, 0.21],
            [2, 'Teclado', 50.0, 0.21],
          ],
        },
      ],
      operationLabel: 'SELECT titulo, ROUND(precio * 1.21, 2) AS total',
      output: {
        title: 'Resultado devuelto',
        accent: 'emerald',
        columns: ['titulo', 'total'],
        rows: [
          ['Monitor 24"', 242.0],
          ['Teclado', 60.5],
        ],
      },
      caption: 'Las columnas calculadas y renombradas con AS solo aparecen en tu resultado; la tabla original no se modifica.',
    },
    workedExamples: [
      {
        title: 'Calcular un descuento y renombrar la columna',
        sql: "SELECT titulo,\n       ROUND(precio * 0.90, 2) AS precio_descuento\nFROM articulos;",
        explanation: 'Multiplica cada precio por 0.90 para aplicar un 10% de descuento, ROUND(..., 2) deja exactamente 2 decimales y AS precio_descuento le da un nombre claro a la nueva columna.',
      },
      {
        title: 'Unir textos y quitar resultados repetidos',
        sql: "SELECT DISTINCT ciudad || ', ' || pais AS ubicacion\nFROM sucursales;",
        explanation: 'El operador || une textos (siempre entre comillas simples) en una sola columna. DISTINCT hace que cada ciudad y país aparezcan una sola vez aunque haya varias sucursales ahí.',
      },
    ],
    commonMistakes: [
      'Escribir texto entre comillas dobles ("Madrid") en vez de comillas simples (\'Madrid\'). En PostgreSQL, las comillas dobles se usan para nombres de columnas o tablas, no para texto.',
      'Olvidar la coma entre dos columnas del SELECT o el punto y coma ; al final de la consulta.',
    ],
    productionTip:
      'Evita usar SELECT * cuando trabajes con bases reales: pedir solo las columnas que necesitas mantiene tus consultas fáciles de leer, reduce la cantidad de datos enviados y mejora el tiempo de respuesta.',
  },
  {
    moduleId: 'a0000000-0000-0000-0000-000000000002',
    moduleNumber: 2,
    title: 'Filtrado lógico',
    trackTitle: '1. Fundamentos de SQL',
    summary:
      'WHERE te permite quedarte únicamente con las filas que cumplen una condición. Puedes comparar números o fechas (=, <>, >, <, >=, <=), combinar reglas con AND, OR y paréntesis, elegir rangos cerrados con BETWEEN, comprobar listas con IN, buscar partes de texto con LIKE/ILIKE y detectar datos faltantes con IS NULL. Recuerda: NULL significa "dato vacío o sin registrar", y es distinto de 0 o de un texto vacío \'\'.',
    executionOrder: 'FROM (elige la tabla) → WHERE (revisa la condición fila por fila) → SELECT (muestra las columnas de las filas que pasaron)',
    transformDiagram: {
      title: 'Quedarse solo con las filas que cumplen la condición',
      clauseBadge: 'WHERE · BETWEEN · IN · LIKE',
      inputs: [
        {
          title: 'envios',
          accent: 'indigo',
          columns: ['envio_id', 'pais', 'costo', 'entregado'],
          rows: [
            [10, 'España', 12.0, 'si'],
            [11, 'Francia', 45.0, 'no'],
            [12, 'España', 8.5, 'si'],
          ],
        },
      ],
      operationLabel: "WHERE pais = 'España' AND costo <= 15",
      output: {
        title: 'Filas que cumplen',
        accent: 'emerald',
        columns: ['envio_id', 'pais', 'costo'],
        rows: [
          [10, 'España', 12.0],
          [12, 'España', 8.5],
        ],
      },
      caption: 'WHERE evalúa cada fila antes de armar la tabla final y descarta las que no cumplen la regla.',
    },
    workedExamples: [
      {
        title: 'Combinar OR y AND usando paréntesis',
        sql: "SELECT nombre, departamento, salario\nFROM empleados\nWHERE (departamento = 'Datos' OR departamento = 'Backend')\n  AND salario >= 3000;",
        explanation: 'En SQL, AND se evalúa antes que OR (igual que la multiplicación antes que la suma). Los paréntesis aseguran que el salario >= 3000 se exija a ambos departamentos.',
      },
      {
        title: 'Rangos de fechas y búsqueda por texto',
        sql: "SELECT codigo, fecha_alta\nFROM cupones\nWHERE fecha_alta BETWEEN '2024-01-01' AND '2024-06-30'\n  AND codigo LIKE 'PROMO_%';",
        explanation: 'BETWEEN incluye tanto la fecha inicial como la final (siempre en formato AAAA-MM-DD entre comillas simples). En LIKE, % representa cualquier cantidad de caracteres y _ un solo carácter.',
      },
    ],
    commonMistakes: [
      'Escribir WHERE columna = NULL en lugar de WHERE columna IS NULL. Como NULL significa "desconocido", compararlo con = nunca da verdadero y devuelve 0 filas.',
      'Mezclar AND y OR sin paréntesis: SQL agrupa primero el AND y puedes terminar incluyendo filas que no querías.',
    ],
    productionTip:
      'En PostgreSQL, LIKE distingue entre mayúsculas y minúsculas. Si buscas texto escrito por personas y no sabes cómo viene capitalizado, usa ILIKE o convierte con LOWER().',
  },
  {
    moduleId: 'a0000000-0000-0000-0000-000000000003',
    moduleNumber: 3,
    title: 'Ordenamiento y paginación',
    trackTitle: '1. Fundamentos de SQL',
    summary:
      'Sin ORDER BY, una base de datos no te garantiza en qué orden aparecerán las filas. Con ORDER BY defines el criterio de orden (ASC de menor a mayor o de la A a la Z, y DESC al revés). Si dos filas empatan, puedes agregar un segundo criterio separado por coma para decidir cuál va primero. Por último, LIMIT recorta la cantidad de filas devueltas y OFFSET salta las primeras filas para mostrar páginas siguientes.',
    executionOrder: 'FROM → WHERE → SELECT → ORDER BY (ordena el resultado) → LIMIT / OFFSET (recorta la página)',
    transformDiagram: {
      title: 'Ordenar de mayor a menor, desempatar y recortar',
      clauseBadge: 'ORDER BY · LIMIT · OFFSET',
      inputs: [
        {
          title: 'puntajes',
          accent: 'indigo',
          columns: ['usuario_id', 'puntos'],
          rows: [
            [1, 80],
            [2, 95],
            [3, 95],
          ],
        },
      ],
      operationLabel: 'ORDER BY puntos DESC, usuario_id ASC LIMIT 2',
      output: {
        title: 'Primeros 2 lugares con desempate claro',
        accent: 'emerald',
        columns: ['usuario_id', 'puntos'],
        rows: [
          [2, 95],
          [3, 95],
        ],
      },
      caption: 'Agregar usuario_id ASC como segundo criterio asegura que el resultado siempre salga en el mismo orden cuando hay empates.',
    },
    workedExamples: [
      {
        title: 'Ordenar por dos columnas y tomar los primeros',
        sql: "SELECT titulo, categoria, precio\nFROM articulos\nORDER BY categoria ASC, precio DESC\nLIMIT 5;",
        explanation: 'Primero ordena alfabéticamente por categoría (ASC); dentro de cada categoría, muestra primero los más caros (DESC), y al final deja solo 5 filas.',
      },
      {
        title: 'Mostrar la segunda página de resultados (5 por página)',
        sql: "SELECT ticket_id, prioridad, creado_en\nFROM soporte\nORDER BY prioridad DESC, ticket_id ASC\nLIMIT 5 OFFSET 5;",
        explanation: 'OFFSET 5 salta las primeras 5 filas ya ordenadas (la página 1) y LIMIT 5 muestra las siguientes 5 (la página 2).',
      },
    ],
    commonMistakes: [
      'Usar LIMIT sin ORDER BY: podrías recibir filas diferentes en cada ejecución.',
      'Ordenar solo por una columna con valores repetidos cuando necesitas un orden exacto: añade siempre un identificador único como segundo criterio.',
    ],
    productionTip:
      'Combina siempre LIMIT y OFFSET con un ORDER BY estable (terminando en un ID único) para que al cambiar de página no se repitan ni se pierdan filas.',
  },
  {
    moduleId: 'a0000000-0000-0000-0000-000000000004',
    moduleNumber: 4,
    title: 'Agregación y agrupación',
    trackTitle: '1. Fundamentos de SQL',
    summary:
      'Las funciones de resumen convierten muchas filas en un solo dato útil: COUNT(*) cuenta filas, COUNT(DISTINCT columna) cuenta valores únicos, SUM() suma, AVG() promedia, y MIN()/MAX() encuentran el menor y el mayor. Con GROUP BY haces estos cálculos por separado para cada grupo (por ejemplo, por país o categoría). Si quieres filtrar filas individuales antes de agrupar usa WHERE; si quieres filtrar grupos ya calculados usa HAVING.',
    executionOrder: 'FROM → WHERE (filtra filas) → GROUP BY (arma grupos) → COUNT / SUM / AVG → HAVING (filtra grupos) → SELECT → ORDER BY',
    transformDiagram: {
      title: 'Resumir filas por grupo y filtrar con HAVING',
      clauseBadge: 'GROUP BY · HAVING · COUNT · SUM',
      inputs: [
        {
          title: 'ventas',
          accent: 'indigo',
          columns: ['region', 'monto'],
          rows: [
            ['Norte', 100],
            ['Norte', 150],
            ['Sur', 40],
          ],
        },
      ],
      operationLabel: 'GROUP BY region HAVING SUM(monto) > 100',
      output: {
        title: 'Solo grupos que superan 100',
        accent: 'emerald',
        columns: ['region', 'total'],
        rows: [['Norte', 250]],
      },
      caption: 'WHERE descarta filas sueltas antes de agrupar; HAVING descarta grupos completos después de sumar o contar.',
    },
    workedExamples: [
      {
        title: 'Resumen general de toda la tabla (sin GROUP BY)',
        sql: "SELECT COUNT(*) AS total_ordenes,\n       SUM(importe) AS suma_total,\n       ROUND(AVG(importe), 2) AS promedio\nFROM movimientos\nWHERE estado = 'valido';",
        explanation: 'Como no hay GROUP BY, toda la tabla filtrada se resume en una única fila con los tres indicadores.',
      },
      {
        title: 'Resumen por categoría filtrando grupos con HAVING',
        sql: "SELECT categoria,\n       COUNT(*) AS total_items,\n       COUNT(DISTINCT usuario_id) AS usuarios_unicos\nFROM movimientos\nWHERE estado = 'valido'\nGROUP BY categoria\nHAVING COUNT(*) >= 3;",
        explanation: 'WHERE quita primero los movimientos inválidos. Después GROUP BY agrupa por categoría y HAVING deja solo las categorías con 3 o más movimientos.',
      },
    ],
    commonMistakes: [
      'Intentar filtrar un cálculo agregado dentro de WHERE (por ejemplo, WHERE COUNT(*) > 2). PostgreSQL marca error porque WHERE corre antes de agrupar; eso va en HAVING.',
      'Mostrar una columna normal en el SELECT junto con SUM() o COUNT() sin incluir esa columna en GROUP BY.',
    ],
    productionTip:
      'Ten clara la diferencia entre COUNT(*) (cuenta todas las filas, aunque tengan celdas vacías) y COUNT(columna) (solo cuenta las filas donde esa columna no es NULL).',
  },
  {
    moduleId: 'b0000000-0000-0000-0000-000000000005',
    moduleNumber: 5,
    title: 'Uniones base (INNER JOIN)',
    trackTitle: '2. SQL Relacional',
    summary:
      'En una base de datos bien organizada no se repite toda la información en una sola tabla gigante: se reparte en varias tablas conectadas por IDs. La clave primaria identifica de forma única a cada fila en su tabla (por ejemplo, autor_id en autores) y la clave foránea guarda ese mismo número en otra tabla para enlazarla (autor_id en libros). INNER JOIN ... ON combina ambas tablas mostrando únicamente las filas que tienen pareja en los dos lados.',
    executionOrder: 'FROM tabla_a → INNER JOIN tabla_b ON coincidencia → WHERE (si hay filtro) → SELECT → ORDER BY',
    transformDiagram: {
      title: 'Unir dos tablas por su clave en común',
      clauseBadge: 'INNER JOIN · ON',
      inputs: [
        {
          title: 'autores',
          accent: 'indigo',
          columns: ['autor_id', 'nombre'],
          rows: [
            [1, 'Ada'],
            [2, 'Alan'],
          ],
        },
        {
          title: 'libros',
          accent: 'cyan',
          columns: ['libro_id', 'autor_id', 'titulo'],
          rows: [[10, 1, 'Notas analíticas']],
        },
      ],
      operationLabel: 'INNER JOIN libros ON autores.autor_id = libros.autor_id',
      output: {
        title: 'Solo filas con coincidencia en ambas tablas',
        accent: 'emerald',
        columns: ['nombre', 'titulo'],
        rows: [['Ada', 'Notas analíticas']],
      },
      caption: 'Alan no tiene libros registrados, por eso no aparece en el resultado de un INNER JOIN.',
    },
    workedExamples: [
      {
        title: 'Unión simple usando alias cortos de tabla',
        sql: "SELECT e.nombre, d.nombre_depto\nFROM empleados e\nINNER JOIN departamentos d ON e.depto_id = d.depto_id;",
        explanation: 'Las letras e y d son alias cortos para no repetir los nombres largos de las tablas. Poner e. o d. delante de cada columna evita confusiones cuando ambas tablas tienen una columna con el mismo nombre.',
      },
      {
        title: 'Unión con filtro WHERE sobre la tabla unida',
        sql: "SELECT e.nombre, d.nombre_depto, e.salario\nFROM empleados e\nINNER JOIN departamentos d ON e.depto_id = d.depto_id\nWHERE d.nombre_depto = 'Ingeniería'\nORDER BY e.salario DESC, e.empleado_id ASC;",
        explanation: 'Después del ON puedes usar WHERE para filtrar usando columnas de cualquiera de las dos tablas conectadas.',
      },
    ],
    commonMistakes: [
      'Olvidar la condición ON o conectar columnas equivocadas: si no coincide la relación correcta, el motor mezcla todas las filas contra todas y multiplica los resultados.',
      'Escribir una columna que existe en ambas tablas sin su alias (por ejemplo, solo depto_id): PostgreSQL responderá que la referencia es ambigua.',
    ],
    productionTip:
      'Escribe siempre INNER JOIN ... ON de forma explícita en vez de separar tablas con coma en FROM. Así es evidente cómo se relacionan las tablas y evitas cruces accidentales.',
  },
  {
    moduleId: 'b0000000-0000-0000-0000-000000000006',
    moduleNumber: 6,
    title: 'Ausencias y ceros (LEFT JOIN y COALESCE)',
    trackTitle: '2. SQL Relacional',
    summary:
      'Cuando quieres mantener todas las filas de la tabla principal aunque no tengan registros relacionados en la segunda tabla, usa LEFT JOIN. Si una fila no encuentra pareja a la derecha, SQL la conserva y rellena las columnas de la derecha con NULL. Esto te sirve para dos cosas muy comunes: encontrar registros sin actividad filtrando WHERE id_derecha IS NULL, y mostrar 0 en lugar de NULL al contar con COUNT(columna_derecha) o sumar con COALESCE(SUM(monto), 0).',
    executionOrder: 'FROM tabla_izq → LEFT JOIN tabla_der ON condición (pone NULL si no coincide) → WHERE → GROUP BY → SELECT',
    transformDiagram: {
      title: 'Conservar todas las filas de la tabla izquierda',
      clauseBadge: 'LEFT JOIN · IS NULL · COALESCE',
      inputs: [
        {
          title: 'cursos',
          accent: 'indigo',
          columns: ['curso_id', 'nombre'],
          rows: [
            [1, 'SQL'],
            [2, 'Python'],
          ],
        },
        {
          title: 'inscripciones',
          accent: 'cyan',
          columns: ['curso_id', 'alumno_id'],
          rows: [[1, 99]],
        },
      ],
      operationLabel: 'LEFT JOIN inscripciones ON cursos.curso_id = inscripciones.curso_id',
      output: {
        title: 'Todos los cursos, aunque no tengan alumnos',
        accent: 'emerald',
        columns: ['nombre', 'alumno_id'],
        rows: [
          ['SQL', 99],
          ['Python', null],
        ],
      },
      caption: 'Python no tiene alumnos, pero sigue apareciendo con NULL en alumno_id. Así puedes detectarlo o contarlo como 0.',
    },
    workedExamples: [
      {
        title: 'Encontrar filas sin ningún registro relacionado',
        sql: "SELECT u.usuario_id, u.email\nFROM usuarios u\nLEFT JOIN sesiones s ON u.usuario_id = s.usuario_id\nWHERE s.sesion_id IS NULL;",
        explanation: 'LEFT JOIN trae a todos los usuarios; luego WHERE s.sesion_id IS NULL deja únicamente a quienes nunca han tenido una sesión.',
      },
      {
        title: 'Contar y sumar mostrando 0 en vez de NULL',
        sql: "SELECT u.nombre,\n       COUNT(o.orden_id) AS total_ordenes,\n       COALESCE(SUM(o.monto), 0) AS total_gastado\nFROM usuarios u\nLEFT JOIN ordenes o ON u.usuario_id = o.usuario_id\nGROUP BY u.usuario_id, u.nombre;",
        explanation: 'COUNT(o.orden_id) devuelve 0 cuando no hay órdenes (mientras COUNT(*) devolvería 1). COALESCE reemplaza el NULL de SUM() por un 0 limpio.',
      },
    ],
    commonMistakes: [
      'Poner un filtro sobre la tabla derecha dentro de WHERE (por ejemplo, WHERE s.activa = true) después de un LEFT JOIN: eso elimina las filas que quedaron en NULL y hace que el LEFT JOIN se comporte como un INNER JOIN. Si quieres conservar las filas sin pareja, pon ese filtro dentro del ON.',
      'Usar COUNT(*) después de un LEFT JOIN cuando quieres contar coincidencias: COUNT(*) cuenta también la fila vacía con NULL como 1; usa COUNT(tabla_der.id) para obtener 0.',
    ],
    productionTip:
      'En reportes de dinero o cantidades, envuelve siempre SUM() con COALESCE(SUM(monto), 0) cuando uses LEFT JOIN para que los totales sin movimiento muestren 0 y no un campo vacío (NULL).',
  },
  {
    moduleId: 'b0000000-0000-0000-0000-000000000007',
    moduleNumber: 7,
    title: 'Cadenas Multi-Tabla',
    trackTitle: '2. SQL Relacional',
    summary:
      'Muchas preguntas del negocio necesitan datos repartidos en 3, 4 o 5 tablas. Para resolverlas, encadenas varios JOIN uno detrás de otro siguiendo el camino de las claves (por ejemplo: pedidos → detalle → artículos → categorías). El cuidado principal está en no mezclar dos tablas distintas de "uno a muchos" en el mismo paso, porque las filas se multiplican y las sumas salen infladas.',
    executionOrder: 'FROM A → JOIN B ON A=B → JOIN C ON B=C → JOIN D ON C=D → WHERE → GROUP BY → SELECT',
    transformDiagram: {
      title: 'Conectar varias tablas siguiendo sus claves',
      clauseBadge: 'MULTI-JOIN · CADENA 3+ TABLAS',
      inputs: [
        {
          title: 'orden (1) → detalle (varios) → item (1)',
          accent: 'indigo',
          columns: ['tabla_a', 'tabla_puente', 'tabla_c'],
          rows: [['orden #4', 'detalle #12', 'item Laptop']],
        },
      ],
      operationLabel: 'JOIN puente ON ... JOIN destino ON ...',
      output: {
        title: 'Una fila con datos de las 3 tablas',
        accent: 'emerald',
        columns: ['orden_id', 'item', 'subtotal'],
        rows: [[4, 'Laptop', 1299.99]],
      },
      caption: 'Apóyate en el Diagrama ER para ver qué columna conecta cada tabla antes de escribir tu consulta.',
    },
    workedExamples: [
      {
        title: 'Conectar 4 tablas partiendo del detalle',
        sql: "SELECT o.orden_id, c.nombre, a.titulo, d.cantidad\nFROM ordenes o\nINNER JOIN clientes c ON o.cliente_id = c.cliente_id\nINNER JOIN detalle d ON o.orden_id = d.orden_id\nINNER JOIN articulos a ON d.articulo_id = a.articulo_id;",
        explanation: 'Cada JOIN agrega una tabla más conectando su clave con una tabla que ya incluiste arriba. Con alias cortos (o, c, d, a) el código sigue siendo fácil de leer.',
      },
      {
        title: 'Sumar importes desde el detalle sin duplicar',
        sql: "SELECT cat.nombre_cat,\n       SUM(d.cantidad * d.precio_unit) AS vendido\nFROM categorias cat\nINNER JOIN articulos a ON cat.cat_id = a.cat_id\nINNER JOIN detalle d ON a.articulo_id = d.articulo_id\nGROUP BY cat.cat_id, cat.nombre_cat;",
        explanation: 'Se multiplica cantidad por precio_unit en cada línea de detalle y luego se suma por categoría, evitando repetir el total general de una orden varias veces.',
      },
    ],
    commonMistakes: [
      'Unir al mismo tiempo dos tablas distintas que tienen varias filas por registro (por ejemplo, líneas de detalle y pagos sobre una misma orden sin resumirlos antes): eso multiplica las filas entre sí y duplica las sumas.',
      'Conectar dos tablas por columnas con valores numéricos parecidos pero que no representan la misma clave.',
    ],
    productionTip:
      'Si necesitas comparar totales que vienen de dos tablas distintas con varios registros cada una, resume cada tabla por separado (usando una CTE con WITH) antes de unirlas.',
  },
  {
    moduleId: 'b0000000-0000-0000-0000-000000000008',
    moduleNumber: 8,
    title: 'Operadores de conjuntos',
    trackTitle: '2. SQL Relacional',
    summary:
      'Mientras que JOIN pega columnas lado a lado, los operadores de conjuntos apilan resultados uno debajo del otro. UNION junta dos listas quitando repetidos, UNION ALL las junta conservando todo, INTERSECT devuelve solo lo que aparece en ambas listas y EXCEPT devuelve lo que está en la primera pero no en la segunda. Para que funcionen, ambas consultas deben tener el mismo número de columnas y tipos compatibles.',
    executionOrder: 'Consulta A → [UNION | UNION ALL | INTERSECT | EXCEPT] → Consulta B → ORDER BY al final',
    transformDiagram: {
      title: 'Comparar dos listas y obtener la diferencia',
      clauseBadge: 'UNION · INTERSECT · EXCEPT',
      inputs: [
        {
          title: 'Lista A (enero)',
          accent: 'indigo',
          columns: ['ciudad'],
          rows: [['Madrid'], ['Lima']],
        },
        {
          title: 'Lista B (febrero)',
          accent: 'cyan',
          columns: ['ciudad'],
          rows: [['Lima'], ['Bogotá']],
        },
      ],
      operationLabel: 'EXCEPT (en A pero no en B)',
      output: {
        title: 'Resultado',
        accent: 'emerald',
        columns: ['ciudad'],
        rows: [['Madrid']],
      },
      caption: 'Las dos consultas deben mostrar la misma cantidad de columnas y en el mismo orden de tipos (por ejemplo, texto con texto).',
    },
    workedExamples: [
      {
        title: 'Unir dos listas de ciudades indicando de dónde viene cada una',
        sql: "SELECT ciudad, 'oficina' AS origen FROM oficinas\nUNION\nSELECT ciudad, 'evento' AS origen FROM eventos\nORDER BY ciudad ASC, origen ASC;",
        explanation: 'Ambas consultas devuelven 2 columnas de texto. Los nombres finales de columna se toman de la primera consulta y ORDER BY se coloca una sola vez al final.',
      },
      {
        title: 'Quitar los elementos de una segunda lista con EXCEPT',
        sql: "SELECT email FROM suscriptores_web\nEXCEPT\nSELECT email FROM usuarios_baja\nORDER BY email ASC;",
        explanation: 'Devuelve únicamente los correos que siguen en suscriptores_web y no aparecen en usuarios_baja.',
      },
    ],
    commonMistakes: [
      'Intentar combinar una consulta de 2 columnas con otra de 3 columnas, o mezclar una columna de fecha con una de texto en la misma posición.',
      'Escribir un ORDER BY en medio de la consulta (antes de UNION/EXCEPT) en lugar de ponerlo al final de todo.',
    ],
    productionTip:
      'Si sabes que no existen filas repetidas o necesitas conservarlas todas, elige UNION ALL en lugar de UNION: se evita el paso extra de buscar y quitar duplicados y es más rápido.',
  },
  {
    moduleId: 'c0000000-0000-0000-0000-000000000009',
    moduleNumber: 9,
    title: 'Subconsultas',
    trackTitle: '3. Consultas Avanzadas',
    summary:
      'Una subconsulta es simplemente una consulta dentro de otra, escrita entre paréntesis. Sirve para no escribir números fijos a mano: puedes calcular un promedio global para comparar con > o = (subconsulta escalar), generar una lista dinámica para usar con IN, o comprobar si existe al menos una fila relacionada con EXISTS / NOT EXISTS.',
    executionOrder: 'Subconsulta interna (calcula el valor o lista) → Consulta principal (filtra usando ese resultado)',
    transformDiagram: {
      title: 'Comparar cada fila contra un valor calculado dinámicamente',
      clauseBadge: 'Escalar · IN · EXISTS',
      inputs: [
        {
          title: 'salarios',
          accent: 'indigo',
          columns: ['id', 'sueldo'],
          rows: [
            [1, 1000],
            [2, 2000],
            [3, 3000],
          ],
        },
      ],
      operationLabel: 'WHERE sueldo > (SELECT AVG(sueldo) FROM salarios)',
      output: {
        title: 'Filas mayores al promedio (2000)',
        accent: 'emerald',
        columns: ['id', 'sueldo'],
        rows: [[3, 3000]],
      },
      caption: 'La consulta entre paréntesis calcula 2000 automáticamente; si mañana cambian los salarios, el filtro sigue funcionando.',
    },
    workedExamples: [
      {
        title: 'Filtrar usando una lista obtenida de otra tabla (IN)',
        sql: "SELECT nombre, email\nFROM empleados\nWHERE depto_id IN (\n  SELECT depto_id\n  FROM departamentos\n  WHERE pais = 'México'\n);",
        explanation: 'Primero obtiene los IDs de departamentos ubicados en México y después muestra solo los empleados que pertenecen a alguno de esos IDs.',
      },
      {
        title: 'Comprobar ausencia de registros de forma segura (NOT EXISTS)',
        sql: "SELECT p.proyecto_id, p.nombre\nFROM proyectos p\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM tareas t\n  WHERE t.proyecto_id = p.proyecto_id\n);",
        explanation: 'Revisa para cada proyecto si existe alguna tarea asociada. Si no encuentra ninguna, lo devuelve en el resultado.',
      },
    ],
    commonMistakes: [
      'Usar NOT IN (SELECT ...) cuando la columna de la subconsulta puede tener valores NULL: un solo NULL hace que toda la consulta devuelva 0 filas. Usa NOT EXISTS para evitar ese problema.',
      'Devolver varias filas en una subconsulta que se compara con = o > (esos operadores solo aceptan un único valor).',
    ],
    productionTip:
      'Para preguntar "si existe o no existe al menos un registro relacionado", prefiere EXISTS / NOT EXISTS: se detienen en la primera coincidencia y nunca fallan cuando hay valores NULL.',
  },
  {
    moduleId: 'c0000000-0000-0000-0000-000000000010',
    moduleNumber: 10,
    title: 'Lógica condicional (CASE WHEN)',
    trackTitle: '3. Consultas Avanzadas',
    summary:
      'CASE WHEN te permite aplicar reglas del tipo "si pasa esto, devuelve este valor; si no, este otro" directamente dentro de una consulta. Es muy útil para etiquetar filas en categorías (por ejemplo: Alto, Medio, Bajo) y también para calcular resúmenes por condición en columnas separadas combinando SUM(CASE WHEN ... THEN ... ELSE 0 END) o COUNT(CASE WHEN ... THEN 1 END).',
    executionOrder: 'Revisa cada WHEN de arriba hacia abajo → devuelve el primer THEN que se cumpla → si ninguno se cumple, devuelve ELSE (o NULL si no hay ELSE)',
    transformDiagram: {
      title: 'Asignar una etiqueta según una regla',
      clauseBadge: 'CASE WHEN · THEN · ELSE · END',
      inputs: [
        {
          title: 'envios',
          accent: 'indigo',
          columns: ['id', 'dias'],
          rows: [
            [1, 1],
            [2, 5],
          ],
        },
      ],
      operationLabel: "CASE WHEN dias <= 2 THEN 'Express' ELSE 'Estándar' END",
      output: {
        title: 'Columna etiquetada',
        accent: 'emerald',
        columns: ['id', 'nivel'],
        rows: [
          [1, 'Express'],
          [2, 'Estándar'],
        ],
      },
      caption: 'Las condiciones se revisan en orden: en cuanto una se cumple, se asigna su etiqueta y se pasa a la siguiente fila.',
    },
    workedExamples: [
      {
        title: 'Clasificar valores en tres rangos',
        sql: "SELECT envio_id, dias,\n       CASE\n         WHEN dias <= 2 THEN 'Express'\n         WHEN dias <= 5 THEN 'Estándar'\n         ELSE 'Lento'\n       END AS tipo_envio\nFROM envios;",
        explanation: 'Primero evalúa el rango más corto (<= 2). Si una fila tiene dias = 4, falla el primero, cumple el segundo y recibe la etiqueta Estándar.',
      },
      {
        title: 'Contar distintos estados en columnas separadas',
        sql: "SELECT COUNT(*) AS total,\n       SUM(CASE WHEN estado = 'cerrado' THEN 1 ELSE 0 END) AS cerrados,\n       SUM(CASE WHEN estado = 'abierto' THEN 1 ELSE 0 END) AS abiertos\nFROM tickets;",
        explanation: 'Cada fila suma 1 solo en la columna que coincide con su estado y 0 en las demás, mostrando el resumen en una sola fila.',
      },
    ],
    commonMistakes: [
      'Olvidar cerrar el bloque con la palabra END.',
      'Poner la condición más amplia arriba (por ejemplo, WHEN precio > 100 antes que WHEN precio > 500): un precio de 800 entraría en la primera regla y nunca llegaría a la segunda.',
      'Usar COUNT(CASE WHEN cond THEN 0 END) sin ELSE: COUNT cuenta cualquier valor que no sea NULL, incluido el 0, así que usar THEN 1 (sin ELSE) es lo correcto.',
    ],
    productionTip:
      'Cuando uses CASE para etiquetar texto o sumar valores, escribe siempre un ELSE explícito para evitar que aparezcan valores NULL inesperados.',
  },
  {
    moduleId: 'c0000000-0000-0000-0000-000000000011',
    moduleNumber: 11,
    title: 'CTEs modulares (WITH)',
    trackTitle: '3. Consultas Avanzadas',
    summary:
      'Una CTE (Common Table Expression) se escribe con WITH al inicio de la consulta y te deja guardar un resultado temporal con nombre para usarlo después como si fuera una tabla. Sirve para dividir consultas largas en pasos cortos y fáciles de leer (por ejemplo: primero resumir por persona, luego calcular el promedio de esos resúmenes y al final filtrar).',
    executionOrder: 'CTE 1 → CTE 2 (puede leer a CTE 1) → Consulta SELECT final',
    transformDiagram: {
      title: 'Dividir un problema en pasos con nombre',
      clauseBadge: 'WITH · CTEs ENCADENADAS',
      inputs: [
        {
          title: 'Paso 1: resumen (CTE)',
          accent: 'indigo',
          columns: ['usuario_id', 'gasto'],
          rows: [
            [1, 500],
            [2, 120],
          ],
        },
      ],
      operationLabel: 'WITH resumen AS (...) SELECT ... FROM resumen',
      output: {
        title: 'Resultado final limpio',
        accent: 'emerald',
        columns: ['usuario_id', 'gasto', 'nivel'],
        rows: [[1, 500, 'VIP']],
      },
      caption: 'La tabla temporal solo existe mientras corre esa consulta; no guarda nada permanente en la base de datos.',
    },
    workedExamples: [
      {
        title: 'Una CTE para separar el resumen del orden final',
        sql: "WITH ventas_por_area AS (\n  SELECT area, SUM(monto) AS total_area\n  FROM operaciones\n  GROUP BY area\n)\nSELECT area, total_area\nFROM ventas_por_area\nORDER BY total_area DESC, area ASC;",
        explanation: 'Primero se calcula el total por área dentro del bloque WITH y luego la consulta final solo lee y ordena ese resultado.',
      },
      {
        title: 'Dos CTEs seguidas separadas por coma',
        sql: "WITH totales_mes AS (\n  SELECT vendedor_id, SUM(venta) AS total_vendedor\n  FROM operaciones\n  GROUP BY vendedor_id\n),\npromedio_equipo AS (\n  SELECT AVG(total_vendedor) AS media FROM totales_mes\n)\nSELECT t.vendedor_id, t.total_vendedor\nFROM totales_mes t\nCROSS JOIN promedio_equipo p\nWHERE t.total_vendedor > p.media;",
        explanation: 'Fíjate que WITH se escribe una sola vez al principio; la segunda CTE se separa con una coma y ya puede leer el resultado de la primera.',
      },
    ],
    commonMistakes: [
      'Volver a escribir la palabra WITH antes de la segunda CTE (WITH cte1 AS (...), WITH cte2 AS (...)). Solo debes poner una coma entre ellas.',
      'Poner un punto y coma ; al final de una CTE en lugar de ponerlo al final de toda la consulta.',
    ],
    productionTip:
      'Cuando una consulta tiene más de un paso de cálculo o se vuelve difícil de seguir a simple vista, usa WITH: cualquier compañero (o tú en unos meses) entenderá la lógica mucho más rápido.',
  },
  {
    moduleId: 'c0000000-0000-0000-0000-000000000012',
    moduleNumber: 12,
    title: 'Funciones de ventana',
    trackTitle: '3. Consultas Avanzadas',
    summary:
      'A diferencia de GROUP BY (que junta varias filas en una sola), las funciones de ventana usan OVER (...) para calcular un ranking, un acumulado o el valor de la fila anterior manteniendo todas las filas originales visibles. Con PARTITION BY reinicias el cálculo en cada grupo y con ORDER BY dentro de OVER decides en qué orden se recorren las filas.',
    executionOrder: 'FROM → WHERE → GROUP BY → Funciones de ventana (OVER) → SELECT → ORDER BY → LIMIT',
    transformDiagram: {
      title: 'Calcular un ranking por grupo sin perder filas',
      clauseBadge: 'OVER · PARTITION BY · ROW_NUMBER · LAG',
      inputs: [
        {
          title: 'ventas_diarias',
          accent: 'indigo',
          columns: ['area', 'dia', 'monto'],
          rows: [
            ['A', '01', 100],
            ['A', '02', 140],
            ['B', '01', 90],
          ],
        },
      ],
      operationLabel: 'ROW_NUMBER() OVER (PARTITION BY area ORDER BY monto DESC)',
      output: {
        title: 'Todas las filas conservadas + su posición',
        accent: 'emerald',
        columns: ['area', 'monto', 'ranking'],
        rows: [
          ['A', 140, 1],
          ['A', 100, 2],
          ['B', 90, 1],
        ],
      },
      caption: 'Cada fila sigue en el resultado y además recibe su puesto dentro de su propia área.',
    },
    workedExamples: [
      {
        title: 'Obtener los 2 mejores de cada grupo (CTE + ROW_NUMBER)',
        sql: "WITH ranked AS (\n  SELECT area, empleado, sueldo,\n         ROW_NUMBER() OVER (PARTITION BY area ORDER BY sueldo DESC, id ASC) AS pos\n  FROM nomina\n)\nSELECT area, empleado, sueldo\nFROM ranked\nWHERE pos <= 2;",
        explanation: 'Como WHERE corre antes que OVER(), se guarda primero el ranking en una CTE y luego se filtra WHERE pos <= 2 afuera.',
      },
      {
        title: 'Comparar una fila con la anterior (LAG) y sumar acumulado',
        sql: "SELECT fecha, monto,\n       LAG(monto) OVER (ORDER BY fecha ASC, id ASC) AS monto_anterior,\n       SUM(monto) OVER (ORDER BY fecha ASC, id ASC) AS acumulado\nFROM ingresos\nORDER BY fecha ASC, id ASC;",
        explanation: 'LAG() lee el monto de la fila previa (en la primera fila devuelve NULL). SUM() con OVER (ORDER BY ...) va sumando fila tras fila en lugar de dar un solo total.',
      },
    ],
    commonMistakes: [
      'Intentar filtrar una función de ventana directo en WHERE (por ejemplo, WHERE ROW_NUMBER() OVER (...) = 1). En SQL hay que calcularla primero en una CTE y filtrarla en el SELECT final.',
      'Confundir las 3 funciones de ranking ante empates: ROW_NUMBER() siempre numera 1, 2, 3; RANK() repite y salta (1, 1, 3); DENSE_RANK() repite sin saltar (1, 1, 2).',
    ],
    productionTip:
      'Incluye siempre una columna única de desempate dentro de OVER (ORDER BY ...) cuando uses ROW_NUMBER(), LAG() o sumas acumuladas para que el resultado sea exactamente igual en cada ejecución.',
  },
  {
    moduleId: 'd0000000-0000-0000-0000-000000000013',
    moduleNumber: 13,
    title: 'Inserción de registros (INSERT)',
    trackTitle: '4. Ingeniería y Manipulación de Datos',
    summary:
      'INSERT INTO agrega filas nuevas a una tabla. Puedes insertar una fila o varias a la vez con VALUES, pedir que PostgreSQL te muestre al instante lo que guardó (como el ID automático) con RETURNING, copiar resultados desde otra tabla con INSERT INTO ... SELECT, y decidir qué hacer si el registro ya existe usando ON CONFLICT ... DO UPDATE (conocido como UPSERT).',
    executionOrder: 'Prepara los datos (VALUES o SELECT) → Genera IDs automáticos y valores por defecto → Revisa reglas (NOT NULL, UNIQUE, claves, CHECK) → Guarda → Devuelve RETURNING',
    transformDiagram: {
      title: 'Insertar una fila y recibir su ID al instante',
      clauseBadge: 'INSERT INTO · VALUES · RETURNING',
      inputs: [
        {
          title: 'departamentos (antes)',
          accent: 'indigo',
          columns: ['depto_id', 'nombre'],
          rows: [
            [1, 'Soporte'],
            [2, 'Ventas'],
          ],
        },
      ],
      operationLabel: "INSERT INTO departamentos (nombre) VALUES ('Datos') RETURNING depto_id, nombre",
      output: {
        title: 'Fila guardada y devuelta',
        accent: 'emerald',
        columns: ['depto_id', 'nombre'],
        rows: [[3, 'Datos']],
      },
      caption: 'PostgreSQL asigna depto_id = 3 automáticamente y RETURNING te lo muestra sin hacer otro SELECT.',
    },
    workedExamples: [
      {
        title: 'Insertar varias filas en una sola instrucción',
        sql: "INSERT INTO sucursales (ciudad, capacidad)\nVALUES\n  ('Monterrey', 1500),\n  ('Bogotá', 1800)\nRETURNING sucursal_id, ciudad;",
        explanation: 'Cada par de paréntesis es una fila nueva separada por coma. Si una falla por algún error, ninguna de las dos se guarda.',
      },
      {
        title: 'Copiar filas desde otra tabla (INSERT INTO ... SELECT)',
        sql: "INSERT INTO archivo_inactivos (usuario_id, correo)\nSELECT usuario_id, correo\nFROM usuarios\nWHERE activo = FALSE;",
        explanation: 'No se escribe VALUES: el SELECT entrega directamente las filas que se van a guardar en archivo_inactivos.',
      },
      {
        title: 'Insertar o actualizar si ya existe (ON CONFLICT)',
        sql: "INSERT INTO saldos (cuenta_id, moneda, monto)\nVALUES (7, 'USD', 100)\nON CONFLICT (cuenta_id, moneda)\nDO UPDATE SET monto = saldos.monto + EXCLUDED.monto;",
        explanation: 'Si el par (7, USD) ya existía, en vez de dar error suma 100 al saldo anterior. EXCLUDED contiene el valor nuevo que intentabas insertar.',
      },
    ],
    commonMistakes: [
      'Escribir la palabra VALUES cuando usas INSERT INTO ... SELECT. En ese formato el SELECT reemplaza por completo a VALUES.',
      'No indicar la lista de columnas en INSERT INTO tabla (col1, col2): si algún día cambia el orden o se agrega una columna nueva, tu inserción fallará.',
    ],
    productionTip:
      'Cuando escribas aplicaciones conectadas a PostgreSQL, añade RETURNING id al final del INSERT para obtener el identificador recién creado en el mismo paso.',
  },
  {
    moduleId: 'd0000000-0000-0000-0000-000000000014',
    moduleNumber: 14,
    title: 'Actualización y eliminación segura (UPDATE y DELETE)',
    trackTitle: '4. Ingeniería y Manipulación de Datos',
    summary:
      'UPDATE cambia valores en filas que ya existen y DELETE FROM borra filas completas. En ambos comandos la cláusula WHERE es fundamental: sin ella modificarías o borrarías toda la tabla. En PostgreSQL también puedes usar RETURNING para ver qué filas cambiaron y UPDATE ... FROM cuando necesitas consultar otra tabla para decidir qué filas actualizar.',
    executionOrder: 'FROM (si cruzas otra tabla) → WHERE (encuentra las filas objetivo) → SET o DELETE (aplica el cambio y revisa reglas) → RETURNING',
    transformDiagram: {
      title: 'Cambiar solo la fila indicada por WHERE',
      clauseBadge: 'UPDATE · SET · FROM · DELETE',
      inputs: [
        {
          title: 'tarifas (antes)',
          accent: 'indigo',
          columns: ['plan_id', 'nivel', 'costo'],
          rows: [
            [1, 'Básico', 100],
            [2, 'Pro', 200],
          ],
        },
      ],
      operationLabel: 'UPDATE tarifas SET costo = 220 WHERE plan_id = 2 RETURNING plan_id, costo',
      output: {
        title: 'tarifas (después)',
        accent: 'emerald',
        columns: ['plan_id', 'nivel', 'costo'],
        rows: [
          [1, 'Básico', 100],
          [2, 'Pro', 220],
        ],
      },
      caption: 'Gracias a WHERE plan_id = 2, el plan Básico queda intacto y solo cambia el plan Pro.',
    },
    workedExamples: [
      {
        title: 'Actualizar usando datos de otra tabla (UPDATE ... FROM)',
        sql: "UPDATE cuentas c\nSET limite_credito = c.limite_credito + 500\nFROM niveles_vip v\nWHERE c.nivel_id = v.nivel_id\n  AND v.categoria = 'Platino';",
        explanation: 'FROM agrega la tabla niveles_vip para poder filtrar por categoria. Fíjate que a la izquierda del signo = en SET va limite_credito sin alias.',
      },
      {
        title: 'Borrar filas específicas y confirmar cuáles eran',
        sql: "DELETE FROM sesiones_temporales\nWHERE expirada = TRUE\nRETURNING sesion_id;",
        explanation: 'Borra únicamente las sesiones vencidas y devuelve la lista de IDs eliminados.',
      },
    ],
    commonMistakes: [
      'Ejecutar UPDATE o DELETE olvidando el WHERE: cambia o borra el 100% de los registros de la tabla.',
      'Poner el alias de la tabla a la izquierda del signo = en SET (SET c.limite = 100 da error en PostgreSQL; lo correcto es SET limite = 100).',
    ],
    productionTip:
      'Antes de lanzar un UPDATE o DELETE importante, haz primero un SELECT con exactamente el mismo WHERE para comprobar cuántas filas y cuáles se van a modificar.',
  },
  {
    moduleId: 'd0000000-0000-0000-0000-000000000015',
    moduleNumber: 15,
    title: 'Creación y evolución de tablas (CREATE, ALTER y DROP)',
    trackTitle: '4. Ingeniería y Manipulación de Datos',
    summary:
      'Con estos comandos defines la estructura de la base de datos. CREATE TABLE crea una tabla nueva indicando el nombre de cada columna, su tipo de dato (SERIAL, INT, VARCHAR, NUMERIC, DATE, BOOLEAN, TEXT) y sus reglas (PRIMARY KEY, REFERENCES para enlazar otra tabla, NOT NULL, CHECK y DEFAULT). ALTER TABLE agrega o cambia columnas sin perder los datos que ya tienes, y DROP TABLE IF EXISTS ... CASCADE elimina una tabla y todo lo que depende de ella.',
    executionOrder: 'Verifica si el objeto existe → Crea, cambia o elimina la tabla → Registra las reglas (PK, FK, CHECK) y valores por defecto',
    transformDiagram: {
      title: 'Agregar una columna nueva sin perder datos existentes',
      clauseBadge: 'CREATE TABLE · CHECK · ALTER · DROP',
      inputs: [
        {
          title: 'sucursales (antes)',
          accent: 'indigo',
          columns: ['id (PK)', 'ciudad'],
          rows: [[1, 'Madrid']],
        },
      ],
      operationLabel: 'ALTER TABLE sucursales ADD COLUMN activa BOOLEAN NOT NULL DEFAULT TRUE',
      output: {
        title: 'sucursales (después)',
        accent: 'emerald',
        columns: ['id (PK)', 'ciudad', 'activa'],
        rows: [[1, 'Madrid', 'true']],
      },
      caption: 'Las filas que ya estaban guardadas reciben automáticamente el valor DEFAULT (true) sin borrarse.',
    },
    workedExamples: [
      {
        title: 'Crear una tabla con enlace a otra y regla CHECK',
        sql: "CREATE TABLE valoraciones (\n  valoracion_id SERIAL PRIMARY KEY,\n  articulo_id INT NOT NULL REFERENCES articulos(articulo_id),\n  puntos INT NOT NULL CHECK (puntos BETWEEN 1 AND 5),\n  creado_en DATE NOT NULL DEFAULT CURRENT_DATE\n);",
        explanation: 'SERIAL PRIMARY KEY numera cada fila automáticamente. REFERENCES impide guardar un artículo que no exista y CHECK rechaza puntuaciones fuera del 1 al 5.',
      },
      {
        title: 'Agregar una columna obligatoria con valor por defecto',
        sql: "ALTER TABLE sucursales\nADD COLUMN activa BOOLEAN NOT NULL DEFAULT TRUE;",
        explanation: 'Como la tabla puede ya tener filas, incluir DEFAULT TRUE permite que las filas viejas queden con un valor válido desde el primer momento.',
      },
    ],
    commonMistakes: [
      'Usar FLOAT o REAL para guardar precios o dinero en lugar de NUMERIC(p, s): los números flotantes pueden producir pequeños errores de redondeo.',
      'Agregar una columna NOT NULL con ALTER TABLE en una tabla que ya tiene filas sin indicar un DEFAULT.',
    ],
    productionTip:
      'En PostgreSQL puedes ejecutar cambios de estructura (CREATE, ALTER, DROP) dentro de una transacción (BEGIN ... COMMIT): si algo falla en medio del cambio, todo vuelve atrás limpiamente.',
  },
  {
    moduleId: 'd0000000-0000-0000-0000-000000000016',
    moduleNumber: 16,
    title: 'Índices y optimización estructural (CREATE INDEX)',
    trackTitle: '4. Ingeniería y Manipulación de Datos',
    summary:
      'Un índice funciona igual que el índice al final de un libro: en vez de leer página por página toda la tabla para encontrar un dato, PostgreSQL va directo al lugar exacto. Con CREATE INDEX creas un índice normal (árbol B-Tree por defecto), con CREATE UNIQUE INDEX además impides valores repetidos en una o varias columnas, con WHERE al final creas un índice parcial solo para las filas que más se buscan, y con DROP INDEX IF EXISTS borras un índice que ya no hace falta.',
    executionOrder: 'Recorre la tabla → Aplica el filtro WHERE (si es índice parcial) → Ordena los valores y revisa que no se repitan (si es UNIQUE) → Guarda el índice',
    transformDiagram: {
      title: 'Buscar directo sin leer toda la tabla',
      clauseBadge: 'CREATE INDEX · UNIQUE · PARTIAL WHERE · DROP INDEX',
      inputs: [
        {
          title: 'Sin índice',
          accent: 'amber',
          columns: ['Operación', 'Qué lee'],
          rows: [["WHERE estado = 'pendiente'", 'Toda la tabla']],
        },
      ],
      operationLabel: "CREATE INDEX idx_pendientes ON ordenes (fecha) WHERE estado = 'pendiente'",
      output: {
        title: 'Con índice parcial',
        accent: 'emerald',
        columns: ['Operación', 'Qué lee'],
        rows: [["WHERE estado = 'pendiente'", 'Solo las filas pendientes']],
      },
      caption: 'Un índice parcial guarda únicamente las filas que cumplen la condición WHERE, así ocupa menos memoria y es muy rápido.',
    },
    workedExamples: [
      {
        title: 'Índice único de dos columnas e índice parcial',
        sql: "-- 1. Evita repetir (usuario_id, plan_id) y acelera búsquedas por usuario\nCREATE UNIQUE INDEX idx_suscripcion_usuario_plan\nON suscripciones (usuario_id, plan_id);\n\n-- 2. Indexa únicamente los tickets que siguen abiertos\nCREATE INDEX idx_tickets_abiertos_prioridad\nON tickets (prioridad)\nWHERE cerrado = FALSE;",
        explanation: 'En un índice de dos columnas importa el orden: (usuario_id, plan_id) acelera búsquedas por usuario_id y por ambos juntos. El índice parcial ignora los tickets ya cerrados.',
      },
      {
        title: 'Eliminar un índice que ya no se utiliza',
        sql: "DROP INDEX IF EXISTS idx_tickets_antiguo;",
        explanation: 'En PostgreSQL no se escribe ON tabla en DROP INDEX. IF EXISTS evita un error si el índice ya había sido borrado antes.',
      },
    ],
    commonMistakes: [
      'Crear índices en todas las columnas sin necesitarlos: cada índice ocupa espacio y hace un poco más lentos los INSERT, UPDATE y DELETE.',
      'Poner primero en un índice de varias columnas una que casi nunca se usa en tus filtros WHERE.',
    ],
    productionTip:
      'Si en una tabla la gran mayoría de filas son datos históricos (por ejemplo, órdenes terminadas) y tu app consulta todo el tiempo solo unas pocas filas activas (pendientes), un índice parcial con WHERE te ahorra mucha memoria y acelera las consultas.',
  },
];

export function getModuleGuide(moduleId: string): ModuleGuide | undefined {
  return MODULE_GUIDES.find((g) => g.moduleId === moduleId);
}
