---
id: minimizacion-del-riesgo-empirico
titulo: Minimización del riesgo empírico
titulo_en: Empirical risk minimization
alias:
  - ERM
  - riesgo empírico
  - error de entrenamiento
modulo: 13
submodulo: '13.1'
orden: 9
nivel: basico
prerrequisitos:
  - funcion-de-perdida-en-aprendizaje-automatico
  - problema-de-optimizacion
relaciones:
  - tipo: relacionado
    id: generalizacion
etiquetas:
  - riesgo empírico
  - entrenamiento
  - optimización
  - media y mediana
  - descenso de gradiente
resumen: >
  Principio que elige, dentro de la familia de hipótesis, la regla con menor pérdida promedio en los
  datos de entrenamiento, como sustituto del riesgo verdadero, que no se puede calcular.
formula: '\hat R_n(f) = \frac{1}{n}\sum_{i=1}^{n} L(y_i, f(\mathbf{x}_i)), \qquad \hat f = \arg\min_{f \in \mathcal{H}} \hat R_n(f)'
visualizacion:
  componente: BiasVarianceViz
  parametros:
    modo: riesgo-empirico
    perdida: cuadratica
    valores:
      atipico: 61
      inicio: 7
      delta: 3
    casos:
      - nombre: 'Tiempos de entrega con un retraso'
        descripcion: 'Ocho entregas entre 12 y 21 minutos y una de 61: la constante de menor error cuadrático es la media, 21.4, arrastrada por el retraso.'
        valores: {atipico: 61, inicio: 7, delta: 3}
      - nombre: 'Sin retraso extremo'
        descripcion: 'Si la novena entrega tarda 22 minutos, la media baja a 17.1 y queda cerca de la mediana, 17.'
        valores: {atipico: 22, inicio: 7, delta: 3}
      - nombre: 'Retraso enorme'
        descripcion: 'Con una entrega de 91 minutos la media sube a 24.8, mientras la mediana sigue en 17.'
        valores: {atipico: 91, inicio: 7, delta: 3}
referencias:
  - clave: hastie-esl
  - clave: murphy
  - clave: james-isl
publicado: true
---

## Intuición

Lo que se quiere es una regla con poco error en todos los casos posibles, incluidos los que aún no ocurren. Pero ese error promedio, el riesgo, depende de una distribución que nadie conoce. Lo único disponible es una muestra. La minimización del riesgo empírico hace la sustitución más directa: reemplaza el promedio sobre todos los casos por el promedio sobre los casos observados, y elige la regla que minimiza este último.

El caso más simple muestra lo que hay detrás. Una mensajería quiere un solo número para anunciar el tiempo de entrega. Si la pérdida es cuadrática, el número que minimiza el error promedio en los datos es la media de los tiempos; si es absoluta, una mediana. El mismo principio produce estimadores distintos según la pérdida, y por eso un solo retraso extremo mueve mucho la primera respuesta y casi nada la segunda.

Con familias de hipótesis más ricas, como rectas o redes neuronales, el principio es el mismo y lo que cambia es la dificultad de encontrar el mínimo, que suele requerir un método de optimización como el descenso de gradiente.

## Definición

:::definicion[Riesgo empírico]
Dada una muestra $\{(\mathbf{x}_i, y_i)\}_{i=1}^{n}$ y una pérdida $L$, el **riesgo empírico** de una regla $f$ es
$$
\hat R_n(f) = \frac{1}{n}\sum_{i=1}^{n} L(y_i, f(\mathbf{x}_i)).
$$
La **minimización del riesgo empírico** elige
$$
\hat f = \arg\min_{f \in \mathcal{H}} \hat R_n(f).
$$
:::

Para cada $f$ fija, $\hat R_n(f)$ es un promedio de variables independientes con media $R(f)$, así que por la ley de los grandes números se acerca a $R(f)$ cuando $n$ crece. Que la regla elegida también tenga riesgo bajo requiere más: que la aproximación sea buena para todas las reglas de $\mathcal{H}$ a la vez.

:::nota[Qué representa cada elemento]
- $y_i$ = el tiempo de la entrega $i$, en minutos.
- $f$ = una regla de predicción; en la visualización, una constante $c$ que se anuncia para todas las entregas.
- $\hat R_n(c)$ = el error promedio de anunciar $c$ en las entregas registradas.
:::

:::nota[Qué hace cada parámetro]
- **Pérdida:** el criterio de error. Si se cambia de cuadrática a absoluta, el minimizador pasa de la media a la mediana.
- **$y^{*}$, dato atípico:** el tiempo de la entrega extrema. Si aumenta, la media se desplaza hacia él; la mediana no se mueve.
- **$c_0$, valor inicial:** dónde empieza el descenso de gradiente. No cambia el mínimo, solo el camino hacia él.
- **$\delta$, umbral de Huber:** si aumenta, el minimizador de Huber se acerca a la media; si disminuye, a la mediana.
:::

:::nota[Qué significa cada símbolo]
- $\hat R_n(f)$: riesgo empírico; $R(f)$: riesgo verdadero; $n$: tamaño de la muestra.
- $L$: pérdida; $\mathcal{H}$: familia de hipótesis; $\hat f$: regla elegida; $\arg\min$: el argumento que minimiza.
- $c$: constante predicha; $\hat c$: la constante óptima; $c_0$: inicio del descenso.
:::

## Cómo usar la visualización

Los puntos en la base son los tiempos de entrega, incluido el atípico. La curva es el riesgo empírico $\hat R(c)$ de anunciar cada constante $c$, para la pérdida elegida, y la línea punteada marca su mínimo. Cada paso de la reproducción da un paso de descenso de gradiente desde $c_0$ y deja un rastro de puntos. El panel compara el minimizador con la media y la mediana de los datos.

Con pérdida cuadrática, reproduce y observa que el descenso termina en la media. Cambia a la absoluta y comprueba que termina en la mediana. Mueve el atípico y observa cuál de los dos mínimos se desplaza.

## Ejemplo

Los tiempos de nueve entregas son 12, 14, 15, 15, 17, 18, 20, 21 y 61 minutos. Se busca la constante $c$ que minimiza el riesgo empírico.

1. Con pérdida cuadrática, $\hat R(c) = \frac{1}{9}\sum (y_i - c)^2$. Su derivada, $-\frac{2}{9}\sum (y_i - c)$, se anula en la media: $\hat c = 193/9 \approx 21.44$ minutos.
2. El riesgo en el mínimo es la varianza poblacional de los datos: $\hat R(21.44) \approx 202.9$. Si se anunciara la mediana, 17, el riesgo cuadrático sería $222.7$, mayor.
3. Con pérdida absoluta, $\hat R(c) = \frac{1}{9}\sum |y_i - c|$, que baja mientras haya más datos a la derecha de $c$ que a la izquierda: el mínimo está en la mediana, 17.
4. El riesgo absoluto en 17 es $(5 + 3 + 2 + 2 + 0 + 1 + 3 + 4 + 44)/9 = 64/9 \approx 7.11$; en la media sería $8.79$.
5. Sin la entrega de 61 minutos, la media de las ocho restantes sería 16.5. Un solo dato movió la respuesta cuadrática casi cinco minutos y la absoluta nada.

:::figura[Pérdida absoluta: con la misma entrega de 61 minutos, el descenso termina en la mediana, 17, y la curva de riesgo tiene una esquina en cada dato.]{componente="BiasVarianceViz"}
```yaml
modo: riesgo-empirico
perdida: absoluta
valores:
  atipico: 61
  inicio: 7
```
:::

## Propiedades

- **Convergencia puntual:** para cada regla fija, $\hat R_n(f) \to R(f)$ con probabilidad 1 al crecer $n$.
- **Optimismo:** como $\hat f$ se elige para minimizar $\hat R_n$, en promedio $\hat R_n(\hat f) \le R(\hat f)$; el error de entrenamiento subestima el de prueba.
- **Consistencia uniforme:** si $\sup_{f \in \mathcal{H}} |\hat R_n(f) - R(f)| \to 0$, el riesgo de $\hat f$ se acerca al de la mejor regla de la familia. Esto se cumple para familias de capacidad limitada.
- **Pérdida y estimador:** con constantes, la pérdida cuadrática da la media, la absoluta la mediana y Huber un compromiso entre ambas.
- **Riesgo empírico regularizado:** para familias muy flexibles se añade una penalización, $\hat R_n(f) + \lambda\,\Omega(f)$, que evita ajustar el ruido.

:::figura[Huber resiste al atípico: con δ = 3 el minimizador coincide aquí con la mediana, 17, porque la entrega de 61 minutos aporta a lo más δ a la derivada y ya no arrastra la estimación hacia la media.]{componente="BiasVarianceViz"}
```yaml
modo: riesgo-empirico
perdida: huber
valores:
  atipico: 61
  inicio: 40
  delta: 3
```
:::

## Errores comunes

- **Tomar el riesgo empírico como el desempeño real.** Es optimista por construcción; el desempeño se mide en datos nuevos.
- **Minimizar sin límite en familias muy flexibles.** Si la familia puede interpolar los datos, el riesgo empírico llega a cero y la regla aprende el ruido.
- **Ignorar que la pérdida cambia el estimador.** Elegir la cuadrática cuando hay atípicos produce una respuesta arrastrada por ellos.
- **Confundir un mínimo local con el global.** En familias no convexas, el optimizador puede detenerse en un mínimo que no es el menor.

:::figura[Retraso enorme: con una entrega de 91 minutos la media, que es el mínimo cuadrático, sube a 24.8 y queda lejos de casi todos los datos.]{componente="BiasVarianceViz"}
```yaml
modo: riesgo-empirico
perdida: cuadratica
valores:
  atipico: 91
  inicio: 7
```
:::

## Conexiones

Combina una [[funcion-de-perdida-en-aprendizaje-automatico|función de pérdida]] con un [[problema-de-optimizacion]], que se resuelve con métodos como el [[descenso-de-gradiente]]. Que la constante óptima sea la [[media-aritmetica]] o la [[mediana]] conecta con la estadística descriptiva. La pregunta de si el mínimo empírico también tiene riesgo bajo es la de la [[generalizacion]], y su versión penalizada es la [[regularizacion-concepto-general|regularización]]. Las condiciones para que funcione las estudian las [[cotas-de-generalizacion]].

## Formulario

:::formula[Riesgo empírico]
$$
\hat R_n(f) = \frac{1}{n}\sum_{i=1}^{n} L(y_i, f(\mathbf{x}_i))
$$

- $\hat R_n(f)$: pérdida promedio de la regla $f$ en la muestra; $n$: número de ejemplos; $L$: pérdida.
- $\mathbf{x}_i$, $y_i$: entrada y salida del ejemplo $i$.
:::

:::formula[Regla elegida]
$$
\hat f = \arg\min_{f \in \mathcal{H}} \hat R_n(f)
$$

- $\mathcal{H}$: familia de hipótesis; $\hat f$: regla con menor riesgo empírico.
:::

:::formula[Constantes óptimas]
$$
\arg\min_c \sum_i (y_i - c)^2 = \bar y, \qquad \arg\min_c \sum_i |y_i - c| = \operatorname{mediana}(y)
$$

- $c$: constante predicha; $\bar y$: media de las respuestas; $\operatorname{mediana}(y)$: valor central.
:::

:::formula[Paso de descenso de gradiente]
$$
c_{t+1} = c_t - \eta\,\hat R'(c_t), \qquad \hat R'(c) = -\frac{2}{n}\sum_i (y_i - c) \text{ para la pérdida cuadrática}
$$

- $c_t$: valor tras $t$ pasos; $\eta$: tamaño de paso; $\hat R'$: derivada del riesgo empírico.
:::

:::formula[Riesgo empírico regularizado]
$$
\hat R_n(f) + \lambda\,\Omega(f)
$$

- $\lambda \ge 0$: peso de la penalización; $\Omega(f)$: medida de la complejidad de $f$.
:::
