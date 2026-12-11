---
id: navaja-de-occam-en-aprendizaje-automatico
titulo: Navaja de Occam en aprendizaje automático
titulo_en: Occam's razor in machine learning
alias:
  - principio de parsimonia
  - navaja de Ockham
  - parsimonia
modulo: 13
submodulo: '13.1'
orden: 15
nivel: intermedio
prerrequisitos:
  - regularizacion-concepto-general
relaciones:
  - tipo: relacionado
    id: sesgo-inductivo
etiquetas:
  - parsimonia
  - simplicidad
  - extrapolación
  - selección de modelos
  - complejidad
resumen: >
  Principio que, entre modelos que explican los datos igual de bien, prefiere el más simple. Los
  modelos simples suelen generalizar mejor porque tienen menos libertad para ajustarse al ruido.
formula: '\hat R_n(f_{\text{simple}}) \approx \hat R_n(f_{\text{complejo}}) \;\Rightarrow\; \text{preferir } f_{\text{simple}}'
visualizacion:
  componente: BiasVarianceViz
  parametros:
    modo: ajuste
    objetivo: lineal
    valores:
      grado: 1
      n: 12
      ruido: 0.15
    casos:
      - nombre: 'Consumo de combustible'
        descripcion: 'Litros contra kilómetros recorridos, una relación casi lineal: la recta tiene error de entrenamiento casi igual al de polinomios mucho más complejos y el menor error de prueba.'
        valores: {grado: 1, n: 12, ruido: 0.15}
      - nombre: 'Explicación rebuscada'
        descripcion: 'Un polinomio de grado 6 apenas mejora el error de entrenamiento y empeora el de prueba, sobre todo en los extremos.'
        valores: {grado: 6, n: 12, ruido: 0.15}
      - nombre: 'Demasiado simple'
        descripcion: 'Una constante, grado 0, es todavía más simple, pero ya no explica los datos: la navaja no pide la regla más simple, sino la más simple que explique bien.'
        valores: {grado: 0, n: 12, ruido: 0.15}
referencias:
  - clave: bishop
  - clave: murphy
  - clave: hastie-esl
publicado: true
---

## Intuición

Una flotilla registra los litros de combustible que gasta cada camión según los kilómetros recorridos. Los puntos caen casi sobre una recta. Una recta los explica con un error pequeño; un polinomio de grado seis los explica con un error un poco menor. ¿Cuál usar? La navaja de Occam, un principio filosófico medieval adaptado al aprendizaje, dice: entre explicaciones que dan cuenta de los hechos igual de bien, quédate con la más simple.

En aprendizaje automático el principio tiene una justificación concreta. Una familia de modelos simples puede producir pocas formas distintas; si una de ellas encaja con los datos, es poco probable que sea por casualidad. Una familia compleja puede encajar con casi cualquier cosa, incluido el ruido, así que su buen ajuste dice menos sobre el proceso real. Por eso, cuando dos modelos empatan en los datos, el simple suele ganar en los casos nuevos, y sobre todo fuera del rango observado.

El principio tiene un límite: pide la explicación más simple que explique bien, no la más simple posible. Una constante es más simple que una recta, pero si los datos suben, la constante no los explica.

## Definición

:::definicion[Navaja de Occam en aprendizaje]
Dados dos modelos $f_1$ y $f_2$ con riesgos empíricos parecidos, $\hat R_n(f_1) \approx \hat R_n(f_2)$, donde $f_1$ pertenece a una familia de menor capacidad, se prefiere $f_1$. En términos de generalización, el error de prueba es aproximadamente el error de entrenamiento más una penalización que crece con la capacidad, de modo que, a igual ajuste, la menor capacidad da menor error esperado.
:::

Las formas operativas del principio son la regularización, que cobra la complejidad dentro de la función objetivo, y los criterios de selección de modelos que suman al ajuste un término por número de parámetros, como el criterio de información de Akaike, $\text{AIC} = 2k - 2\log \hat L$, donde $k$ es el número de parámetros y $\hat L$ la verosimilitud máxima.

:::nota[Qué representa cada elemento]
- $f_1$ = la recta que relaciona litros con kilómetros.
- $f_2$ = un polinomio de grado alto que pasa más cerca de cada punto.
- La penalización por capacidad = cuánto menos confiable es el buen ajuste de una familia que puede ajustarse a casi todo.
:::

:::nota[Qué hace cada parámetro]
- **$d$, grado:** la complejidad de la explicación. Si aumenta por encima de lo necesario, el error de entrenamiento apenas baja y el de prueba sube.
- **$n$, puntos:** si aumenta, la penalización por complejidad pesa menos y un modelo algo más complejo deja de ser riesgoso.
- **$\sigma$, ruido:** si aumenta, hay más ruido que un modelo complejo puede confundir con estructura.
:::

:::nota[Qué significa cada símbolo]
- $f_1$, $f_2$: modelos comparados; $\hat R_n$: error de entrenamiento.
- $k$: número de parámetros; $\hat L$: verosimilitud máxima; $\log$: logaritmo natural.
:::

## Cómo usar la visualización

El proceso verdadero, punteado, es una recta con ruido. El polinomio ajustado es la curva naranja. El panel compara el error de entrenamiento y el de prueba, e indica el grado con menor error de prueba para estos datos. La reproducción sube el grado de uno en uno.

Empieza con la recta y anota ambos errores. Sube al grado 6 y observa que el error de entrenamiento apenas cambia mientras el de prueba sube. Baja a grado 0 y observa que una explicación demasiado simple tampoco sirve.

## Ejemplo

Cuatro camiones recorrieron 0, 1, 2 y 3 cientos de kilómetros y gastaron $0.1$, $1.0$, $2.1$ y $2.9$ decenas de litros. El proceso real es $y = x$ más ruido.

1. Recta de mínimos cuadrados: $\hat f_1(x) = 0.1 + 0.95x$, con error de entrenamiento $0.00375$.
2. Cúbica que pasa por los cuatro puntos: $\hat f_3(x) \approx 0.1 + 0.633x + 0.35x^2 - 0.083x^3$, con error de entrenamiento 0. La mejora en los datos es de apenas $0.00375$.
3. En $x = 1.5$, dentro del rango, ambas predicen casi lo mismo: $1.525$ y $1.556$, con valor real $1.5$.
4. En $x = 4$, la recta predice $3.9$ y la cúbica $2.9$; el valor real es 4.
5. En $x = 5$, la recta predice $4.85$ y la cúbica $1.6$, como si un camión que recorre más gastara menos. La explicación rebuscada ganó en los datos por una diferencia mínima y perdió por mucho fuera de ellos.

:::figura[Explicación rebuscada: con grado 6 la curva pasa un poco más cerca de cada punto, pero se tuerce cerca de los extremos y el error de prueba sube.]{componente="BiasVarianceViz"}
```yaml
modo: ajuste
objetivo: lineal
valores:
  grado: 6
  n: 12
  ruido: 0.15
```
:::

## Propiedades

- **Justificación por capacidad:** las cotas de generalización crecen con la capacidad de la familia, así que a igual error de entrenamiento, menor capacidad implica mejor garantía.
- **Simplicidad relativa:** qué es "simple" depende de la familia y de la representación; una recta es simple en polinomios, no necesariamente en otras bases.
- **No es una ley:** si el proceso es complejo y hay muchos datos, el modelo complejo puede ser el correcto.
- **Criterios formales:** la regularización, el AIC y la longitud mínima de descripción son versiones cuantitativas del principio.
- **Extrapolación:** los modelos simples suelen extrapolar de forma más razonable que los complejos.

:::figura[Curvas de error para un proceso lineal: promediando 30 conjuntos, el error de prueba es mínimo en grado 1 y sube con cada grado extra.]{componente="BiasVarianceViz"}
```yaml
modo: curvas
objetivo: lineal
valores:
  grado: 1
  n: 15
  ruido: 0.15
  promedio: 1
```
:::

## Errores comunes

- **Elegir siempre el modelo más simple.** Si no explica los datos, es subajuste; la navaja solo desempata entre explicaciones adecuadas.
- **Medir la simplicidad solo por el número de parámetros.** La capacidad efectiva también depende de la penalización y del entrenamiento.
- **Usarla como prueba de verdad.** Que un modelo sea simple no lo hace correcto; solo lo hace preferible a igual evidencia.
- **Ignorar el tamaño de muestra.** Con muchos datos, la ventaja de la simplicidad se reduce.

:::figura[Demasiado simple: con grado 0 la regla es una constante que no explica la tendencia y falla tanto en entrenamiento como en prueba.]{componente="BiasVarianceViz"}
```yaml
modo: ajuste
objetivo: lineal
valores:
  grado: 0
  n: 12
  ruido: 0.15
```
:::

## Conexiones

Se pone en práctica con la [[regularizacion-concepto-general|regularización]], que cobra la complejidad, y se justifica con la [[capacidad-de-un-modelo]] y las [[cotas-de-generalizacion]]. Es un [[sesgo-inductivo]] particular: la preferencia por lo simple. Llevada demasiado lejos produce [[sobreajuste-y-subajuste|subajuste]].

## Formulario

:::formula[Regla de desempate]
$$
\hat R_n(f_1) \approx \hat R_n(f_2),\ \operatorname{cap}(f_1) < \operatorname{cap}(f_2) \;\Rightarrow\; \text{preferir } f_1
$$

- $\hat R_n$: error de entrenamiento; $\operatorname{cap}$: capacidad de la familia de cada modelo.
:::

:::formula[Criterio de información de Akaike]
$$
\text{AIC} = 2k - 2\log \hat L
$$

- $k$: número de parámetros; $\hat L$: verosimilitud máxima del modelo; se prefiere el menor AIC.
:::

:::formula[Recta de mínimos cuadrados]
$$
b = \frac{\sum_i (x_i - \bar x)(y_i - \bar y)}{\sum_i (x_i - \bar x)^2}, \qquad a = \bar y - b\,\bar x
$$

- $a$: ordenada; $b$: pendiente; $\bar x$, $\bar y$: medias de los datos.
:::
