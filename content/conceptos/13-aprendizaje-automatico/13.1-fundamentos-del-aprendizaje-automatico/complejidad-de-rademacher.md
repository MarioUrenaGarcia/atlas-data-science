---
id: complejidad-de-rademacher
titulo: Complejidad de Rademacher
titulo_en: Rademacher complexity
alias:
  - complejidad de Rademacher empírica
  - correlación con ruido
modulo: 13
submodulo: '13.1'
orden: 20
nivel: avanzado
prerrequisitos:
  - dimension-vc
relaciones:
  - tipo: relacionado
    id: cotas-de-generalizacion
etiquetas:
  - ruido aleatorio
  - signos de Rademacher
  - capacidad
  - umbrales
  - intervalos
resumen: >
  Mide la capacidad de una clase por qué tan bien sus funciones pueden correlacionarse con signos
  aleatorios puestos sobre los datos. Clases ricas imitan casi cualquier ruido; clases simples no.
formula: '\hat{\mathfrak{R}}_n(\mathcal{H}) = \mathbb{E}_{\sigma}\Big[\sup_{h \in \mathcal{H}} \frac{1}{n}\sum_{i=1}^{n} \sigma_i h(x_i)\Big], \qquad \sigma_i = \pm 1 \text{ con probabilidad } \tfrac{1}{2}'
visualizacion:
  componente: LearningTheoryViz
  parametros:
    modo: rademacher
    clase: umbrales
    valores:
      n: 12
    casos:
      - nombre: 'Umbrales de temperatura'
        descripcion: 'Con 12 lecturas, el mejor umbral imita solo en parte un patrón de signos al azar: la complejidad ronda 0.49.'
        valores: {n: 12}
      - nombre: 'Muchos puntos'
        descripcion: 'Con 60 lecturas la complejidad baja a cerca de 0.24: decrece aproximadamente como 1 entre raíz de n.'
        valores: {n: 60}
      - nombre: 'Pocos puntos'
        descripcion: 'Con 4 lecturas los umbrales imitan 8 de los 16 patrones posibles y la complejidad sube a cerca de 0.71, cerca del valor exacto de 0.75.'
        valores: {n: 4}
referencias:
  - clave: murphy
  - clave: hastie-esl
publicado: true
---

## Intuición

Una manera de saber si un estudiante entiende un tema o solo es hábil para justificar cualquier cosa es darle respuestas al azar y pedirle que las defienda. Si encuentra argumentos convincentes para cualquier combinación, su habilidad no prueba que entienda. La complejidad de Rademacher hace esa prueba con una familia de modelos: pone etiquetas al azar, $+1$ o $-1$, sobre los datos reales y mide qué tan bien puede la mejor función de la familia imitar ese ruido.

Si la familia puede imitar cualquier patrón aleatorio, como la familia de todas las funciones, su correlación con el ruido es 1 y su buen ajuste a etiquetas reales no significa nada. Si la familia es simple, como los umbrales sobre una recta, solo puede imitar patrones con un único cambio de signo, y frente a ruido puro su mejor correlación es baja. Cuantos más puntos hay, más difícil es imitar el ruido, y la complejidad baja.

A diferencia de la dimensión VC, que es un número fijo de la familia, la complejidad de Rademacher se calcula sobre los datos que se tienen y suele dar cotas de generalización más ajustadas.

## Definición

:::definicion[Complejidad de Rademacher empírica]
Sean $x_1, \dots, x_n$ los datos y $\sigma_1, \dots, \sigma_n$ variables independientes que valen $+1$ o $-1$ con probabilidad $1/2$, llamadas **signos de Rademacher**. Para una clase $\mathcal{H}$ de funciones con valores en $[-1, 1]$,
$$
\hat{\mathfrak{R}}_n(\mathcal{H}) = \mathbb{E}_{\sigma}\Big[\sup_{h \in \mathcal{H}} \frac{1}{n}\sum_{i=1}^{n} \sigma_i h(x_i)\Big].
$$
La complejidad de Rademacher $\mathfrak{R}_n(\mathcal{H})$ es su esperanza sobre muestras de tamaño $n$.
:::

:::teorema[Lema de Massart]
Si $\mathcal{H}$ produce a lo más $\Pi$ vectores distintos $(h(x_1), \dots, h(x_n))$ con entradas en $\{-1, 1\}$,
$$
\hat{\mathfrak{R}}_n(\mathcal{H}) \le \sqrt{\frac{2 \ln \Pi}{n}}.
$$
:::

:::nota[Qué representa cada elemento]
- $x_i$ = las lecturas de temperatura, ordenadas.
- $\sigma_i$ = una etiqueta inventada al azar para cada lectura, sin relación con nada real.
- El supremo = la correlación que logra la mejor regla de la familia con ese ruido.
:::

:::nota[Qué hace cada parámetro]
- **Clase:** umbrales, intervalos o todas las funciones. Si se pasa a una clase más rica, la complejidad sube; con todas las funciones vale 1.
- **$n$, número de puntos:** si aumenta, la complejidad de las clases simples baja, como $1/\sqrt{n}$ salvo factores logarítmicos.
:::

:::nota[Qué significa cada símbolo]
- $\hat{\mathfrak{R}}_n$: complejidad empírica; $\mathfrak{R}_n$: su esperanza sobre muestras; $n$: número de puntos.
- $\sigma_i$: signo de Rademacher; $\mathbb{E}_\sigma$: esperanza sobre los signos; $\sup$: máximo sobre la clase.
- $h(x_i)$: valor de la regla en el punto $i$; $\Pi$: número de vectores distintos que produce la clase.
:::

## Cómo usar la visualización

En la vista "Ruido y mejor hipótesis", la fila de círculos son signos al azar sobre los $n$ puntos y la banda de abajo es la regla de la clase que mejor los imita; los recuadros punteados marcan los puntos donde no coincide. Cada paso de la reproducción sortea signos nuevos y el panel promedia la mejor correlación: esa es la complejidad estimada, que se compara con la cota de Massart. La vista "Complejidad contra n" grafica la complejidad de umbrales e intervalos al crecer $n$.

La vista abre con 200 sorteos; agrega 100 más y observa que la estimación casi no cambia. Cambia a intervalos y luego a todas las funciones. En la segunda vista, compara cómo baja cada curva.

## Ejemplo

Se calcula exactamente la complejidad de los umbrales de dos orientaciones sobre tres puntos $x_1 < x_2 < x_3$.

1. Los umbrales producen 6 de los 8 patrones de signos: los que cambian a lo más una vez, como $(-, -, +)$ o $(+, +, -)$, además de $(+, +, +)$ y $(-, -, -)$. Faltan $(+, -, +)$ y $(-, +, -)$.
2. Para los 6 patrones de signos que la clase puede producir, la mejor regla los copia y la correlación es $1$.
3. Para $\sigma = (+, -, +)$, la mejor regla acierta dos de tres, por ejemplo con $(+, +, +)$: correlación $(1 - 1 + 1)/3 = 1/3$. Lo mismo para $(-, +, -)$.
4. Promedio sobre los 8 patrones igualmente probables: $\hat{\mathfrak{R}}_3 = (6 \cdot 1 + 2 \cdot \tfrac{1}{3})/8 \approx 0.833$.
5. La cota de Massart, $\sqrt{2 \ln 6 / 3} \approx 1.09$, es mayor que 1 y no informa con tan pocos puntos; con $n = 100$ y $\Pi = 200$ da $\sqrt{2 \ln 200 / 100} \approx 0.326$.

:::figura[Intervalos sobre ruido: con 12 puntos, el mejor intervalo cubre el tramo más largo de signos positivos; la complejidad estimada es mayor que la de los umbrales.]{componente="LearningTheoryViz"}
```yaml
modo: rademacher
clase: intervalos
valores:
  n: 12
```
:::

## Propiedades

- **Entre 0 y 1:** para funciones con valores en $\{-1, 1\}$, $0 \le \hat{\mathfrak{R}}_n \le 1$, con 1 si la clase fragmenta los puntos.
- **Monótona en la clase:** si $\mathcal{H}_1 \subset \mathcal{H}_2$, la complejidad de $\mathcal{H}_1$ no es mayor.
- **Decrece con n:** para clases de dimensión VC finita $d$, es del orden de $\sqrt{d \ln n / n}$.
- **Depende de los datos:** se calcula sobre la muestra concreta, así que puede ser menor que lo que sugiere la dimensión VC.
- **Controla la generalización:** con probabilidad al menos $1 - \delta$, la brecha entre riesgo y riesgo empírico de toda la clase está acotada por $2\mathfrak{R}_n + \sqrt{\ln(1/\delta)/(2n)}$, para pérdidas en $[0, 1]$.

:::figura[Todas las funciones: la clase de todos los etiquetados imita cualquier patrón de signos y su complejidad vale exactamente 1, para cualquier n.]{componente="LearningTheoryViz"}
```yaml
modo: rademacher
clase: todas
valores:
  n: 12
```
:::

## Errores comunes

- **Pensar que mide el error del modelo.** Mide la capacidad de la clase para ajustarse a ruido, no el desempeño en un problema.
- **Confundir los signos con etiquetas reales.** Son aleatorios a propósito; su papel es representar lo que no tiene estructura.
- **Olvidar el supremo.** Se toma la mejor función de la clase para cada sorteo, no una función fija.
- **Usar pocos sorteos.** La esperanza sobre los signos se estima con muchos sorteos; con pocos, la estimación es ruidosa.

:::figura[Pocos puntos: con 4 puntos los umbrales imitan la mitad de los patrones de signos y la complejidad sube a cerca de 0.75.]{componente="LearningTheoryViz"}
```yaml
modo: rademacher
clase: umbrales
valores:
  n: 4
```
:::

## Conexiones

Es una alternativa a la [[dimension-vc]] para medir la [[capacidad-de-un-modelo]], y se calcula como una [[esperanza-matematica]] sobre signos aleatorios. Su uso principal está en las [[cotas-de-generalizacion]]. Los signos de Rademacher son una [[distribucion-de-bernoulli]] trasladada a los valores $-1$ y $+1$.

## Formulario

:::formula[Complejidad de Rademacher empírica]
$$
\hat{\mathfrak{R}}_n(\mathcal{H}) = \mathbb{E}_{\sigma}\Big[\sup_{h \in \mathcal{H}} \frac{1}{n}\sum_{i=1}^{n} \sigma_i h(x_i)\Big]
$$

- $\hat{\mathfrak{R}}_n(\mathcal{H})$: complejidad de Rademacher empírica de la clase $\mathcal{H}$ sobre $n$ puntos fijos; $\mathcal{H}$: clase de reglas; $\sigma_i \in \{-1, 1\}$: signos independientes equiprobables; $\mathbb{E}_{\sigma}$: promedio sobre los sorteos de los signos; $\sup_{h \in \mathcal{H}}$: el mayor valor que alcanza alguna regla de la clase; $h(x_i)$: valor de la regla en el punto $i$; $n$: número de puntos.
:::

:::formula[Lema de Massart]
$$
\hat{\mathfrak{R}}_n(\mathcal{H}) \le \sqrt{\frac{2 \ln \Pi}{n}}
$$

- $\hat{\mathfrak{R}}_n(\mathcal{H})$: complejidad de Rademacher empírica; $\Pi$: número de vectores de valores distintos que la clase produce sobre los $n$ puntos; $n$: número de puntos; $\ln$: logaritmo natural.
:::

:::formula[Cota de generalización]
$$
\sup_{h} \big(R(h) - \hat R_n(h)\big) \le 2\mathfrak{R}_n + \sqrt{\frac{\ln(1/\delta)}{2n}}
$$

- Vale con probabilidad al menos $1 - \delta$ para pérdidas en $[0, 1]$; $R$: riesgo; $\hat R_n$: riesgo empírico; $\mathfrak{R}_n$: complejidad de Rademacher esperada, el promedio de $\hat{\mathfrak{R}}_n$ sobre las muestras de $n$ puntos; $n$: número de ejemplos; $\delta$: probabilidad de que la cota falle; $\ln$: logaritmo natural.
:::

:::formula[Crecimiento de umbrales e intervalos]
$$
\Pi_{\text{umbrales}}(n) = 2n, \qquad \Pi_{\text{intervalos}}(n) = \frac{n(n+1)}{2} + 1
$$

- $\Pi$: número de patrones de signos que cada clase produce; $n$: número de puntos distintos.
:::
