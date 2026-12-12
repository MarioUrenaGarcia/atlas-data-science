---
id: bosque-aleatorio
titulo: Bosque aleatorio (random forest)
titulo_en: Random forest
alias:
  - random forest
  - bosques aleatorios
  - RF
modulo: 13
submodulo: '13.7.1'
orden: 1
nivel: intermedio
prerrequisitos:
  - dilema-sesgo-varianza
  - correlacion-de-pearson
  - validacion-por-retencion-hold-out
relaciones:
  - tipo: relacionado
    id: sobreajuste-y-subajuste
  - tipo: relacionado
    id: varianza
etiquetas:
  - métodos de ensamble
  - árboles de decisión
  - reducción de varianza
  - votación
  - clasificación
resumen: >
  Conjunto de muchos árboles de decisión, cada uno entrenado con una muestra bootstrap y con
  variables sorteadas en cada corte, cuya votación es mucho más estable y precisa que cualquier árbol.
formula: '\hat{f}_B(\mathbf{x}) = \operatorname{moda}\{\hat{f}_1(\mathbf{x}), \dots, \hat{f}_B(\mathbf{x})\}'
visualizacion:
  componente: RandomForestLab
  parametros:
    modo: idea
    conjunto: lunas
    semilla: 4
referencias:
  - clave: hastie-esl
    capitulo: '15'
  - clave: james-isl
    capitulo: '8'
publicado: true
---

## Intuición

Un árbol de decisión profundo se parece a un experto muy detallista que memoriza los casos que vio: acierta en ellos, pero cambia de opinión de forma notable si le muestran otros casos de la misma población. Esa sensibilidad a la muestra es varianza, y es el defecto principal de los árboles.

El **bosque aleatorio** reúne muchos de esos expertos y los pone a votar. Cada árbol se entrena con una muestra distinta, obtenida sacando datos con reemplazo del conjunto original, y en cada corte solo puede elegir entre unas cuantas variables sorteadas. Así cada árbol se equivoca a su manera, y en la votación esos errores se compensan en buena parte.

La clave es que los árboles sean diferentes. Si todos se parecieran, votarían igual y promediar no serviría de nada: la varianza de un promedio baja mucho cuando sus términos están poco correlacionados y casi nada cuando están muy correlacionados. Por eso el bosque introduce azar a propósito: sacrifica un poco de precisión en cada árbol a cambio de árboles menos parecidos entre sí, y el voto conjunto sale ganando.

## Definición

:::definicion[Bosque aleatorio]
Sea $\{(\mathbf{x}_i, y_i)\}_{i=1}^{n}$ un conjunto de entrenamiento con $p$ variables. Se fijan el número de árboles $B$ y el número $m \le p$ de variables por corte. Para $b = 1, \dots, B$:

1. Se toma una muestra bootstrap: $n$ extracciones con reemplazo del conjunto de entrenamiento.
2. Se construye un árbol de decisión $\hat{f}_b$ con esa muestra, sin podarlo; en cada nodo se sortean $m$ de las $p$ variables y el corte se elige solo entre ellas.

Para clasificar un punto $\mathbf{x}$, cada árbol vota por una clase y el bosque predice la más votada:
$$
\hat{f}_B(\mathbf{x}) = \operatorname{moda}\{\hat{f}_1(\mathbf{x}), \dots, \hat{f}_B(\mathbf{x})\}.
$$
En regresión se promedian las predicciones: $\hat{f}_B(\mathbf{x}) = \frac{1}{B}\sum_{b=1}^{B} \hat{f}_b(\mathbf{x})$.
:::

Los valores usuales son $m = \lfloor\sqrt{p}\rfloor$ en clasificación y $m = \lfloor p/3 \rfloor$ en regresión. Con $m = p$ el método se reduce a promediar árboles entrenados con muestras bootstrap, lo que se conoce como bagging. El bosque no supone ninguna forma para la relación entre las variables y la clase; hereda de los árboles la capacidad de representar fronteras e interacciones complicadas.

:::nota[Qué significa cada símbolo]
- $\mathbf{x}_i$: vector con las $p$ variables del ejemplo $i$; $y_i$: su clase.
- $n$: número de ejemplos de entrenamiento; $p$: número de variables.
- $B$: número de árboles; $b$: índice de un árbol.
- $m$: número de variables sorteadas en cada corte.
- $\hat{f}_b(\mathbf{x})$: clase que predice el árbol $b$ para el punto $\mathbf{x}$.
- $\hat{f}_B(\mathbf{x})$: predicción del bosque con $B$ árboles; $\operatorname{moda}$: el valor más repetido de la lista.
- $\lfloor \cdot \rfloor$: parte entera.
:::

## Cómo usar la visualización

Hay 200 puntos de entrenamiento con forma de dos lunas entrelazadas. La animación agrega árboles uno por uno: el fondo sombrea la clase que gana la votación de los árboles que ya entraron, las líneas ámbar son los cortes del árbol más reciente y el círculo marca un punto donde se cuentan los votos. La curva de abajo compara el error del bosque, medido en 600 puntos de prueba, con el error promedio de un árbol aislado (línea discontinua).

Con la semilla inicial un árbol aislado se equivoca en 14.1 % de los puntos de prueba y el bosque de 60 árboles en 8.3 %. Observa que las líneas ámbar cambian mucho de un árbol al siguiente y que, en cambio, el fondo casi deja de moverse después de unos 20 árboles. Avanza paso a paso al inicio: con 1 a 5 árboles el error baja rápido. Sube el número de árboles a 200 y observa que el error ya no sube.

## Ejemplo

Una planta mide en cada pieza la desviación de su diámetro y de su espesor respecto al valor nominal, en desviaciones estándar. Las piezas cercanas al centro están dentro de tolerancia y las alejadas, fuera. Con 200 piezas inspeccionadas se entrena un bosque de 60 árboles con $m = 1$ y se mide el error en 600 piezas nuevas.

1. El primer árbol, solo, clasifica mal 25.0 % de las piezas nuevas; en promedio, un árbol aislado se equivoca en 21.0 %.
2. Con 5 árboles votando, el error baja a 16.7 %.
3. Con 60 árboles, el error es 15.0 %: el bosque redujo el error en 6 puntos porcentuales respecto a un árbol típico sin usar más datos.
4. En la pieza nominal, con desviaciones $(0, 0)$, los 60 árboles votan "dentro de tolerancia".

El error no baja a cero porque las mediciones tienen ruido: hay piezas fuera de tolerancia que caen en la zona central, y ningún modelo puede distinguirlas.

:::figura[Piezas dentro y fuera de tolerancia: un árbol aislado falla en 21.0 % de las piezas nuevas, en promedio, y el bosque de 60 árboles en 15.0 %. En la pieza nominal los 60 árboles votan dentro de tolerancia.]{componente="RandomForestLab"}
```yaml
modo: idea
conjunto: circulo
ruido: 0.15
semilla: 1
clases:
  - fuera de tolerancia
  - dentro de tolerancia
variables:
  - desviación del diámetro
  - desviación del espesor
contexto: Cada punto es una pieza; las coordenadas son sus desviaciones respecto al valor nominal.
```
:::

## Propiedades

- **Varianza de un promedio correlacionado.** Si cada árbol tiene varianza $\sigma^2$ en un punto fijo y cada par de árboles tiene correlación $\rho$, el promedio de $B$ árboles tiene varianza

$$
\operatorname{Var}\big(\bar{f}_B(\mathbf{x})\big) = \rho\,\sigma^2 + \frac{1-\rho}{B}\,\sigma^2,
$$

donde $\bar{f}_B$ es el promedio de las predicciones, $\sigma^2$ la varianza de un árbol y $\rho$ la correlación entre dos árboles. El segundo término desaparece al agregar árboles; el primero no. Con $\sigma^2 = 1$ y $\rho = 0.3$, un árbol tiene varianza 1, el promedio de 10 árboles $0.3 + 0.7/10 = 0.37$ y el de 40 árboles $0.3175$.

:::demostracion
Sea $\bar{f}_B = \frac{1}{B}\sum_b \hat{f}_b$. Por la varianza de una suma, $\operatorname{Var}(\bar{f}_B) = \frac{1}{B^2}\big(\sum_b \operatorname{Var}(\hat{f}_b) + \sum_{b \ne c} \operatorname{Cov}(\hat{f}_b, \hat{f}_c)\big)$. Hay $B$ varianzas iguales a $\sigma^2$ y $B(B-1)$ covarianzas iguales a $\rho\sigma^2$, así que $\operatorname{Var}(\bar{f}_B) = \frac{B\sigma^2 + B(B-1)\rho\sigma^2}{B^2} = \frac{\sigma^2}{B} + \rho\sigma^2 - \frac{\rho\sigma^2}{B}$, que es la fórmula.
:::

:::figura[Varianza del promedio con correlación 0.3 entre árboles: baja de 1 a 0.37 con 10 árboles y a 0.318 con 40, pero nunca baja del piso 0.3. Los puntos son la varianza observada en 2000 bosques simulados.]{componente="RandomForestLab"}
```yaml
modo: varianza
rho: 0.3
arboles: 40
semilla: 1
```
:::

- **Por qué se sortean variables.** El piso $\rho\sigma^2$ solo baja si baja la correlación. Sortear $m < p$ variables por corte impide que todos los árboles empiecen con el mismo corte dominante, y así reduce $\rho$. Con árboles muy parecidos, $\rho = 0.6$, el promedio de 40 árboles conserva una varianza de 0.61.

:::figura[Con correlación 0.6 el promedio de 40 árboles conserva una varianza de 0.61: agregar árboles casi no ayuda cuando todos se parecen.]{componente="RandomForestLab"}
```yaml
modo: varianza
rho: 0.6
arboles: 40
semilla: 1
```
:::

- **Más árboles no sobreajustan.** Al crecer $B$ el voto converge a un límite; el error de prueba se estabiliza en lugar de subir. El costo de más árboles es solo tiempo de cómputo.
- **El sesgo no cambia.** Promediar reduce la varianza, pero el sesgo del bosque es esencialmente el de un árbol. Por eso se usan árboles profundos, de sesgo bajo y varianza alta.

## Errores comunes

- **Pensar que demasiados árboles producen sobreajuste.** Con 200 árboles el error de prueba es 8.5 %, prácticamente el mismo que con 30 (8.8 %) o 100 (8.0 %). El número de árboles se elige por costo de cómputo, no para controlar el sobreajuste.

:::figura[Bosque de 200 árboles sobre las dos lunas: después de unos 30 árboles el error de prueba queda entre 8.0 % y 9.0 % y ya no sube.]{componente="RandomForestLab"}
```yaml
modo: idea
conjunto: lunas
arboles: 200
semilla: 4
```
:::

- **Creer que el voto corrige cualquier modelo.** Promediar no reduce el sesgo. Un bosque de 60 árboles de profundidad 1, que solo hacen un corte cada uno, se queda en 14.0 % de error en las dos lunas, contra 8.3 % con árboles completos.

:::figura[Bosque de árboles con un solo corte: cada árbol es demasiado simple y el voto de 60 de ellos se queda en 14.0 % de error, lejos del 8.3 % de los árboles completos.]{componente="RandomForestLab"}
```yaml
modo: idea
conjunto: lunas
profundidad: 1
semilla: 4
```
:::

- **Confundir bosque aleatorio con bagging.** Ambos usan muestras bootstrap, pero solo el bosque sortea variables en cada corte. Con una variable muy fuerte, todos los árboles de bagging cortan primero por ella y quedan muy correlacionados.

## Conexiones

El bosque aleatorio es una aplicación directa del [[dilema-sesgo-varianza]]: toma un modelo de sesgo bajo y varianza alta y reduce la varianza promediando. La reducción depende de la [[correlacion-de-pearson]] entre las predicciones de los árboles, y el error se mide en datos que no participaron en el entrenamiento, como en la [[validacion-por-retencion-hold-out]]. El [[algoritmo-del-bosque-aleatorio]] detalla cada paso de la construcción; los [[hiperparametros-del-bosque-aleatorio]] controlan la profundidad de los árboles y el número de variables sorteadas; el [[error-fuera-de-bolsa]] da una estimación del error sin conjunto de prueba, y la [[importancia-de-variables-en-bosques-aleatorios]] resume qué variables usa el bosque. Sus fortalezas y debilidades frente a un árbol y frente al boosting están en [[bosque-aleatorio-ventajas-y-limitaciones]].

## Formulario

:::formula[Predicción del bosque en clasificación]
$$
\hat{f}_B(\mathbf{x}) = \operatorname{moda}\{\hat{f}_1(\mathbf{x}), \dots, \hat{f}_B(\mathbf{x})\}
$$

- $\mathbf{x}$: punto que se clasifica.
- $\hat{f}_b(\mathbf{x})$: clase votada por el árbol $b$, entrenado con la muestra bootstrap $b$.
- $B$: número de árboles; $\operatorname{moda}$: la clase con más votos.
:::

:::formula[Predicción del bosque en regresión]
$$
\hat{f}_B(\mathbf{x}) = \frac{1}{B}\sum_{b=1}^{B} \hat{f}_b(\mathbf{x})
$$

- $\hat{f}_b(\mathbf{x})$: valor predicho por el árbol $b$; $B$: número de árboles.
:::

:::formula[Varianza de un promedio de árboles correlacionados]
$$
\operatorname{Var}\big(\bar{f}_B(\mathbf{x})\big) = \rho\,\sigma^2 + \frac{1-\rho}{B}\,\sigma^2
$$

- $\bar{f}_B(\mathbf{x})$: promedio de las predicciones de $B$ árboles en el punto $\mathbf{x}$.
- $\sigma^2$: varianza de la predicción de un árbol, debida a la muestra de entrenamiento y al azar del algoritmo.
- $\rho$: correlación entre las predicciones de dos árboles distintos; $B$: número de árboles.
:::

:::formula[Variables por corte]
$$
m = \lfloor \sqrt{p} \rfloor \ \text{(clasificación)}, \qquad m = \lfloor p/3 \rfloor \ \text{(regresión)}
$$

- $p$: número total de variables; $m$: variables sorteadas en cada corte; $\lfloor \cdot \rfloor$: parte entera.
- Con $m = p$ no hay sorteo y el método es bagging.
:::
