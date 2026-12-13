---
id: varianza-explicada-y-grafico-de-sedimentacion
titulo: Varianza explicada y gráfico de sedimentación
titulo_en: Explained variance and scree plot
alias:
  - gráfico de codo
  - scree plot
  - proporción de varianza explicada
  - regla de Kaiser
modulo: 9
submodulo: '9.1'
orden: 5
nivel: intermedio
prerrequisitos:
  - analisis-de-componentes-principales
relaciones:
  - tipo: relacionado
    id: matriz-de-correlacion
etiquetas:
  - reducción de dimensión
  - número de componentes
  - valores propios
  - análisis multivariado
resumen: >
  Mide qué fracción de la varianza total conserva cada componente principal y la grafica en orden
  decreciente para decidir cuántas componentes vale la pena conservar.
formula: '\frac{\lambda_1 + \dots + \lambda_q}{\lambda_1 + \dots + \lambda_p}'
visualizacion:
  componente: MultivariateDataViz
  parametros:
    modo: sedimentacion
    n: 120
    semilla: 2
    cargasModelo: [[0.9, 0.1], [0.8, 0.2], [0.7, 0], [0.1, 0.85], [0.2, 0.75]]
    contexto: Cinco preguntas de una encuesta de satisfacción, contestadas por 120 clientes. Las tres primeras tratan del servicio y las dos últimas del precio.
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

Después de calcular las componentes principales queda una pregunta práctica: ¿cuántas conservar? Cada componente lleva una parte de la variación total de los datos, y esas partes vienen ordenadas de mayor a menor. Las primeras suelen llevar mucho; las últimas, casi nada que no sea ruido.

La **varianza explicada** de una componente es la fracción de la variación total que lleva. El **gráfico de sedimentación** dibuja esas varianzas en orden, como barras o puntos unidos. Su nombre viene de la geología: al pie de un acantilado se acumula un talud de escombros que baja suave después de la pared. En el gráfico, las primeras componentes forman la pared y el resto el talud. El punto donde la caída se vuelve plana, el **codo**, sugiere dónde cortar.

No hay una regla única. Se suele combinar el codo con una meta de varianza acumulada (por ejemplo, 80 %) y con la regla de Kaiser, que conserva las componentes con más varianza que el promedio. Las tres reglas pueden no coincidir, y la elección final depende del uso que se dará a las componentes.

## Definición

:::definicion[Varianza explicada]
Sean $\lambda_1 \ge \dots \ge \lambda_p \ge 0$ los valores propios de la matriz de covarianza $\mathbf{S}$, o de la matriz de correlación $\mathbf{R}$ si las variables se estandarizan. La **proporción de varianza explicada** por la componente $k$ y la **proporción acumulada** por las $q$ primeras son
$$
\pi_k = \frac{\lambda_k}{\sum_{j=1}^{p} \lambda_j}, \qquad \Pi_q = \sum_{k=1}^{q} \pi_k.
$$
El **gráfico de sedimentación** representa $\lambda_k$, o $\pi_k$, contra $k = 1, \dots, p$.
:::

Reglas usuales para elegir $q$:

- **Codo:** el menor $q$ a partir del cual la curva se aplana.
- **Varianza acumulada:** el menor $q$ con $\Pi_q$ mayor o igual que una meta, como 0.8 o 0.9.
- **Kaiser:** conservar las componentes con $\lambda_k > \bar{\lambda}$, donde $\bar{\lambda} = \frac{1}{p}\sum_j \lambda_j$; con la matriz de correlación, $\bar{\lambda} = 1$.

:::nota[Qué significa cada símbolo]
- $\lambda_k$: valor propio $k$, la varianza de la componente principal $k$; $p$: número de variables.
- $\mathbf{S}$, $\mathbf{R}$: matrices de covarianza y de correlación muestrales.
- $\pi_k$: proporción de la varianza total que explica la componente $k$.
- $\Pi_q$: proporción acumulada por las componentes 1 a $q$; $q$: número de componentes conservadas.
- $\bar{\lambda}$: promedio de los valores propios.
:::

## Cómo usar la visualización

Las barras azules son las varianzas $\lambda_k$ de las componentes, con la escala de la izquierda; la línea amarilla es el porcentaje acumulado, con la escala de la derecha. La línea discontinua naranja marca el valor propio promedio, que con variables estandarizadas vale 1, y la punteada verde, la meta de 80 % acumulado. Al reproducir, las componentes aparecen de una en una y el encabezado suma las varianzas conservadas.

Con la semilla inicial, $\lambda_1 = 2.58$ y $\lambda_2 = 1.35$ quedan sobre la línea del promedio; las otras tres son pequeñas y parecidas. Observa que la regla de Kaiser conserva 2 componentes, con 78.6 %, mientras que la meta del 80 % pide 3. Avanza paso a paso y observa que la línea acumulada sube mucho con las dos primeras componentes y poco con las demás.

## Ejemplo

Una encuesta de cinco preguntas, contestadas por 120 clientes, se analiza con las variables estandarizadas; la varianza total es $p = 5$. Los valores propios son $2.58$, $1.35$, $0.51$, $0.30$ y $0.26$.

1. Proporciones: $\pi_1 = 2.58/5 = 51.6\,\%$, $\pi_2 = 27.1\,\%$, $\pi_3 = 10.1\,\%$, $\pi_4 = 6.1\,\%$ y $\pi_5 = 5.1\,\%$.
2. Acumuladas: $\Pi_1 = 51.6\,\%$, $\Pi_2 = 78.6\,\%$, $\Pi_3 = 88.8\,\%$, $\Pi_4 = 94.9\,\%$.
3. Kaiser: el promedio es $5/5 = 1$ y solo $\lambda_1$ y $\lambda_2$ lo superan: $q = 2$.
4. Meta del 80 %: $\Pi_2 = 78.6\,\% < 80\,\%$ y $\Pi_3 = 88.8\,\%$, así que $q = 3$.
5. Codo: de $\lambda_2 = 1.35$ a $\lambda_3 = 0.51$ la caída es grande y después la curva es casi plana: $q = 2$. Dos de tres reglas eligen dos componentes, que corresponden a los dos temas de la encuesta.

:::figura[El ejemplo paso a paso: al llegar a la tercera componente la línea acumulada cruza la meta del 80 %, aunque la tercera barra ya está bajo el promedio.]{componente="MultivariateDataViz"}
```yaml
modo: sedimentacion
n: 120
semilla: 2
cargasModelo: [[0.9, 0.1], [0.8, 0.2], [0.7, 0], [0.1, 0.85], [0.2, 0.75]]
nombres: [trato, rapidez, limpieza, precio, promociones]
```
:::

## Propiedades

- **Suma uno:** $\sum_k \pi_k = 1$ y $\Pi_q$ crece con $q$ hasta $\Pi_p = 1$.
- **Covarianza o correlación:** con $\mathbf{R}$ la varianza total es $p$ y el promedio vale 1; con $\mathbf{S}$ el promedio es $\operatorname{tr}(\mathbf{S})/p$ y depende de las unidades.
- **Error de reconstrucción:** $1 - \Pi_q$ es la fracción de la suma de cuadrados de los datos centrados que se pierde al conservar $q$ componentes.
- **Las metas altas piden más componentes:** subir la meta del 80 % al 90 % lleva a $q = 4$ en el ejemplo, porque $\Pi_3 = 88.8\,\%$.

:::figura[Con meta del 90 %, la línea acumulada solo la cruza en la cuarta componente, con 94.9 %.]{componente="MultivariateDataViz"}
```yaml
modo: sedimentacion
n: 120
semilla: 2
cargasModelo: [[0.9, 0.1], [0.8, 0.2], [0.7, 0], [0.1, 0.85], [0.2, 0.75]]
umbral: 0.9
```
:::

:::figura[Con tres variables en sus unidades, sin estandarizar, el promedio es $3.50/3 = 1.17$: solo $\lambda_1 = 2.59$ lo supera, y la meta del 80 % pide dos componentes, con 89.2 %.]{componente="MultivariateDataViz"}
```yaml
modo: sedimentacion
n: 150
semilla: 1
estandarizar: false
```
:::

## Errores comunes

- **Aplicar la regla de Kaiser a ciegas.** Con datos casi sin estructura, por puro azar muestral algunas componentes superan el promedio. En la figura de abajo, cinco variables con correlaciones de apenas 0.09 dan $\lambda_1 = 1.56$ y $\lambda_2 = 1.06$: Kaiser conserva dos componentes que juntas explican solo 52.4 %, y no hay codo.
- **Usar la regla de Kaiser con la matriz de covarianza pensando que el umbral es 1.** El umbral 1 solo vale con variables estandarizadas.
- **Creer que una meta fija sirve para todo.** Para visualizar bastan dos componentes aunque expliquen 60 %; para comprimir datos sin perder detalle puede hacer falta 99 %.
- **Leer la varianza explicada como importancia de las variables.** Mide cuánto de la variación total lleva cada componente, no cuánto pesa cada variable.

:::figura[Sin estructura: las cinco barras bajan despacio, sin codo; la regla de Kaiser retiene dos componentes con solo 52.4 % y la meta del 80 % pide cuatro.]{componente="MultivariateDataViz"}
```yaml
modo: sedimentacion
n: 120
semilla: 3
cargasModelo: [[0.3], [0.3], [0.3], [0.3], [0.3]]
```
:::

## Conexiones

Las varianzas que se grafican son los valores propios del [[analisis-de-componentes-principales]], calculados casi siempre sobre la [[matriz-de-correlacion]]. Con el número de componentes elegido se interpretan las [[cargas-y-puntuaciones-de-componentes]] y se dibuja el [[biplot]]. La fracción perdida es el error de la [[aproximacion-de-bajo-rango]] que da la [[pca-mediante-svd]].

## Formulario

:::formula[Proporción explicada por una componente]
$$
\pi_k = \frac{\lambda_k}{\sum_{j=1}^{p} \lambda_j}
$$

- $\lambda_k$: varianza de la componente $k$; $p$: número de variables; el denominador es la varianza total.
:::

:::formula[Proporción acumulada]
$$
\Pi_q = \sum_{k=1}^{q} \pi_k = \frac{\lambda_1 + \dots + \lambda_q}{\lambda_1 + \dots + \lambda_p}
$$

- $q$: número de componentes conservadas; $\Pi_q$: fracción de la varianza total que conservan.
:::

:::formula[Regla de Kaiser]
$$
\text{conservar } k \text{ si } \lambda_k > \bar{\lambda} = \frac{1}{p} \sum_{j=1}^{p} \lambda_j
$$

- $\bar{\lambda}$: promedio de los valores propios; vale 1 con la matriz de correlación.
:::

:::formula[Varianza total]
$$
\sum_{j=1}^{p} \lambda_j = \operatorname{tr}(\mathbf{S}), \qquad \sum_{j=1}^{p} \lambda_j = \operatorname{tr}(\mathbf{R}) = p
$$

- $\operatorname{tr}$: traza; $\mathbf{S}$: matriz de covarianza; $\mathbf{R}$: matriz de correlación.
:::
