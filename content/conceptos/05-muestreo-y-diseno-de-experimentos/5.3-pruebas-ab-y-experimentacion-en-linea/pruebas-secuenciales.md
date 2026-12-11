---
id: pruebas-secuenciales
titulo: Pruebas secuenciales
titulo_en: Sequential tests
alias:
  - diseño secuencial por grupos
  - fronteras de detención
  - análisis intermedios
  - O'Brien-Fleming
  - Pocock
modulo: 5
submodulo: '5.3'
orden: 6
nivel: intermedio
prerrequisitos:
  - problema-de-espiar-resultados
relaciones:
  - tipo: relacionado
    id: poder-estadistico-en-la-planeacion-de-experimentos
etiquetas:
  - análisis intermedios
  - error tipo I
  - detención temprana
  - ensayos clínicos
resumen: >
  Procedimientos que permiten revisar los datos varias veces durante un experimento y detenerlo antes,
  usando fronteras de decisión ajustadas para que la probabilidad total de falso positivo siga siendo α.
formula: '\text{detener en } k \text{ si } |Z_k| \ge c_k, \qquad P\Big(\bigcup_{k=1}^{K} \{|Z_k| \ge c_k\} \;\Big|\; H_0\Big) = \alpha'
visualizacion:
  componente: ABTestSimulator
  parametros:
    modo: secuencial
    frontera: obrien-fleming
    revisiones: 5
    experimentos: 100
    usuariosPorRevision: 8000
    tasa: 0.1
    efectoRelativo: 0
referencias:
  - clave: kohavi
publicado: true
---

## Intuición

Mirar los resultados de un experimento varias veces infla los falsos positivos si en cada mirada se usa el umbral de 1.96. Pero mirar tiene ventajas reales: si una variante es claramente mejor, o claramente dañina, detener temprano ahorra tiempo y usuarios. Las **pruebas secuenciales** permiten mirar sin pagar ese precio: antes de empezar se fija cuántas revisiones habrá y qué umbral tendrá cada una, y los umbrales se eligen más exigentes que 1.96 de manera que, sumando todas las oportunidades de equivocarse, la probabilidad total de un falso positivo siga siendo 5 %.

Hay dos estilos clásicos. La frontera de **Pocock** usa el mismo umbral en todas las revisiones, algo mayor que 1.96. La de **O'Brien-Fleming** es muy exigente al principio y se relaja hacia el final, donde queda casi en 1.96: casi nunca detiene temprano por casualidad y, si se llega al final, el experimento pierde muy poco poder respecto de uno sin revisiones.

## Definición

:::definicion[Prueba secuencial por grupos]
Se planean $K$ revisiones igualmente espaciadas. En la revisión $k$ se calcula el estadístico acumulado $Z_k$ y se detiene el experimento declarando diferencia si $|Z_k| \ge c_k$. Las fronteras $c_1, \dots, c_K$ se eligen para que
$$
P\Big(\bigcup_{k=1}^{K} \{|Z_k| \ge c_k\} \;\Big|\; H_0\Big) = \alpha.
$$
Con $\alpha = 0.05$ bilateral, la frontera de **Pocock** es constante, $c_k = c_P$; la de **O'Brien-Fleming** es $c_k = c_{OF}\sqrt{K/k}$.
:::

Las constantes dependen de $K$: para $K = 5$, $c_P = 2.413$ y $c_{OF} = 2.040$. Las fronteras se calculan con la distribución conjunta de $Z_1, \dots, Z_K$, que bajo la hipótesis nula es la de una caminata aleatoria normal: $\operatorname{Cov}(Z_j, Z_k) = \sqrt{j/k}$ para $j \le k$. Una generalización, la función de gasto de $\alpha$, permite revisiones en momentos no planeados con exactitud.

:::nota[Qué significa cada símbolo]
- $K$: número de revisiones planeadas; $k$: revisión actual.
- $Z_k$: estadístico de prueba con los datos acumulados hasta la revisión $k$.
- $c_k$: frontera de detención en la revisión $k$.
- $c_P$, $c_{OF}$: constantes de las fronteras de Pocock y de O'Brien-Fleming.
- $\alpha$: probabilidad total de error tipo I; $H_0$: hipótesis de no efecto.
:::

## Cómo usar la visualización

Cada línea es un experimento sin efecto real; muestra el estadístico $z$ acumulado en cada una de 5 revisiones. Las líneas punteadas negras son las fronteras: un experimento que las toca se detiene y se vuelve rojo. Las lecturas cuentan los falsos positivos y el número promedio de revisiones usadas.

Experimentos sugeridos:

- Con O'Brien-Fleming, observa que casi ningún experimento se detiene en las primeras revisiones.
- Cambia a "Sin corrección": la frontera es 1.96 en todas las revisiones y los falsos positivos aumentan.
- Pon una mejora real de 10 %: muchos experimentos se detienen antes del final, ahorrando usuarios.

## Ejemplo

Con 5 revisiones y $\alpha = 0.05$:

1. O'Brien-Fleming: $c_k = 2.040\sqrt{5/k}$, es decir $4.56$, $3.23$, $2.63$, $2.28$ y $2.04$.
2. Pocock: $2.413$ en las cinco revisiones.
3. Sin corrección (1.96 en cada revisión), la probabilidad de falso positivo sería de aproximadamente 14 %.
4. Si en la revisión 3 el estadístico es $z = 2.5$, con O'Brien-Fleming no se detiene ($2.5 < 2.63$), pero con Pocock sí ($2.5 \ge 2.413$): el experimento terminaría ahí.
5. En la revisión final, O'Brien-Fleming exige $2.04$, muy cerca de $1.96$; Pocock exige $2.413$.

:::figura[Frontera de Pocock con 5 revisiones: el mismo umbral en todas, más alto que 1.96, y la proporción de falsos positivos vuelve a ser cercana a 5 %.]{componente="ABTestSimulator"}
```yaml
modo: secuencial
frontera: pocock
revisiones: 5
experimentos: 400
usuariosPorRevision: 8000
tasa: 0.1
efectoRelativo: 0
```
:::

## Propiedades

- **Controlan el error tipo I total** en $\alpha$ con cualquier número de revisiones planeadas.
- **Ahorran usuarios cuando hay efecto:** en promedio terminan antes del tamaño máximo.
- **O'Brien-Fleming casi no pierde poder** frente a una prueba de tamaño fijo; Pocock detiene antes pero exige más en la revisión final.
- **Requieren planearse de antemano:** el número y momento de las revisiones, o la función de gasto de $\alpha$.

:::figura[Propiedad del ahorro: con una mejora real de 10 %, la mayoría de los experimentos se detiene antes de la quinta revisión.]{componente="ABTestSimulator"}
```yaml
modo: secuencial
frontera: obrien-fleming
revisiones: 5
experimentos: 100
usuariosPorRevision: 8000
tasa: 0.1
efectoRelativo: 0.1
```
:::

## Errores comunes

- **Agregar revisiones no planeadas** sin una función de gasto de $\alpha$: el control del error se pierde.
- **Reportar la estimación del efecto de un experimento detenido temprano sin corregir:** tiende a exagerar el efecto.
- **Comparar el estadístico de la última revisión con 1.96 en lugar de con la frontera de O'Brien-Fleming.** Con 5 revisiones, la frontera final es 2.04: un estadístico de 2.0 parece significativo contra 1.96, pero el diseño secuencial ya gastó parte de $\alpha$ en las revisiones intermedias y no lo declara significativo.

:::figura[Error de revisar sin frontera: con 10 revisiones comparadas siempre contra 1.96, la proporción de falsos positivos en experimentos sin efecto sube muy por encima de 5 %.]{componente="ABTestSimulator"}
```yaml
modo: secuencial
frontera: ninguna
revisiones: 10
experimentos: 400
usuariosPorRevision: 4000
tasa: 0.1
efectoRelativo: 0
```
:::

## Conexiones

Las pruebas secuenciales resuelven el [[problema-de-espiar-resultados]] y se planean junto con el [[poder-estadistico-en-la-planeacion-de-experimentos|poder del experimento]], que debe calcularse para el tamaño máximo. Nacieron en los ensayos clínicos, donde detener temprano un tratamiento eficaz o dañino es una obligación ética. La prueba secuencial de razón de probabilidades lleva la idea al extremo, revisando después de cada observación.

## Formulario

:::formula[Regla de detención]
$$
\text{detener en } k \text{ si } |Z_k| \ge c_k
$$

- $Z_k$: estadístico acumulado; $c_k$: frontera en la revisión $k$.
:::

:::formula[Control del error tipo I]
$$
P\Big(\bigcup_{k=1}^{K} \{|Z_k| \ge c_k\} \;\Big|\; H_0\Big) = \alpha
$$

- $P(\cdot \mid H_0)$: probabilidad cuando no hay efecto; $\bigcup$: que ocurra en alguna revisión.
- $Z_k$: estadístico acumulado; $c_k$: frontera en la revisión $k$; $K$: revisiones planeadas.
- $\alpha$: nivel de significancia total del procedimiento.
:::

:::formula[Fronteras clásicas]
$$
c_k^{\text{Pocock}} = c_P, \qquad c_k^{\text{OF}} = c_{OF}\sqrt{\frac{K}{k}}
$$

- $c_k^{\text{Pocock}}$, $c_k^{\text{OF}}$: fronteras de Pocock y de O'Brien-Fleming en la revisión $k$.
- $c_P$, $c_{OF}$: constantes que dependen de $K$ y $\alpha$; $K$: revisiones planeadas.
- Para $K = 5$ y $\alpha = 0.05$: $c_P = 2.413$, $c_{OF} = 2.040$.
:::

:::formula[Correlación entre estadísticos acumulados]
$$
\operatorname{Cov}(Z_j, Z_k) = \sqrt{\frac{j}{k}}, \qquad j \le k
$$

- $Z_j$, $Z_k$: estadísticos acumulados en las revisiones $j$ y $k$, con $j \le k$.
- $\operatorname{Cov}$: covarianza, igual a la correlación porque ambos tienen varianza 1.
- Válido bajo la hipótesis nula con revisiones igualmente espaciadas.
:::
