---
id: nivel-de-confianza-y-cobertura
titulo: Nivel de confianza y cobertura
titulo_en: Confidence level and coverage
alias:
  - probabilidad de cobertura
  - cobertura nominal
  - cobertura real
modulo: 6
submodulo: '6.3'
orden: 3
nivel: basico
prerrequisitos:
  - intervalo-de-confianza
etiquetas:
  - inferencia
  - intervalos
  - cobertura
  - supuestos
resumen: >
  El nivel de confianza es la cobertura que el método promete; la cobertura real es la proporción de veces
  que el intervalo contiene al parámetro. Coinciden solo si se cumplen los supuestos del método.
formula: 'C(\theta) = P_\theta\big(L(\mathbf{X}) \le \theta \le U(\mathbf{X})\big),\qquad \text{nominal} = 1 - \alpha'
visualizacion:
  componente: IntervalCoverage
  parametros:
    modo: media
    metodo: t
    n: 5
    mu: 20
    sigma: 5
    poblacion: asimetrica
referencias:
  - clave: casella-berger
    capitulo: '9'
  - clave: wasserman
  - clave: agresti
publicado: true
---

## Intuición

Un fabricante de paracaídas promete que sus paracaídas abren el 99 % de las veces. Esa es la cifra **nominal**. La cifra **real** es la que se mide al lanzarlos; si el paracaídas se usa en condiciones distintas a las de las pruebas, puede ser menor. Con los intervalos de confianza pasa lo mismo. Un intervalo "al 95 %" está diseñado para cubrir al parámetro el 95 % de las veces bajo ciertos supuestos (normalidad, muestras grandes, independencia). Si los supuestos fallan, la cobertura real puede ser menor y el intervalo engaña.

Comparar la cobertura real con la nominal es la forma de juzgar un método de intervalos. Por eso se simulan muchas muestras con un parámetro conocido y se cuenta cuántos intervalos aciertan.

## Definición

:::definicion[Cobertura]
La **probabilidad de cobertura** de un procedimiento de intervalos en el valor $\theta$ es
$$
C(\theta) = P_\theta\big(L(\mathbf{X}) \le \theta \le U(\mathbf{X})\big).
$$
El **nivel de confianza** (o coeficiente de confianza) es $\inf_\theta C(\theta)$. El **nivel nominal** $1 - \alpha$ es el que el método declara; un método es **exacto** si $C(\theta) = 1 - \alpha$, **conservador** si $C(\theta) \ge 1 - \alpha$ y **liberal** si queda por debajo.
:::

Con datos discretos, como los conteos binomiales, la cobertura oscila con $\theta$ y no puede ser exactamente $1 - \alpha$ en todos los valores.

:::nota[Qué significa cada símbolo]
- $C(\theta)$: probabilidad de cobertura cuando el parámetro vale $\theta$.
- $L$, $U$: extremos del intervalo; $\mathbf{X}$: muestra.
- $1 - \alpha$: nivel nominal; $\inf$: mínimo (ínfimo) sobre todos los valores de $\theta$.
:::

## Cómo usar la visualización

Muestras de 5 datos de una población asimétrica (exponencial desplazada) con media 20, e intervalos $t$ al 95 %. El intervalo $t$ supone normalidad, que aquí no se cumple. Las lecturas comparan la cobertura observada con la nominal.

Experimentos sugeridos:

1. Reproducir 500 muestras: la cobertura queda claramente por debajo de 95 %.
2. Cambiar la población a normal: la cobertura vuelve a 95 %, porque el intervalo $t$ es exacto bajo normalidad.
3. Volver a la asimétrica y subir $n$ a 100: el teorema central del límite rescata la cobertura.

## Ejemplo

Intervalo de Wald para una proporción con $n = 30$ ensayos y proporción verdadera $p = 0.1$, al 95 % nominal.

1. Para cada conteo $x = 0, \dots, 30$ se calcula el intervalo $\hat{p} \pm 1.96\sqrt{\hat{p}(1 - \hat{p})/30}$.
2. Se suman las probabilidades binomiales $P(X = x)$ de los conteos cuyo intervalo contiene 0.1.
3. El resultado es $C(0.1) = 0.81$: el intervalo "al 95 %" acierta solo el 81 % de las veces.
4. Con el método de Wilson, la cobertura en el mismo caso es 0.97.

:::figura[Wald con 30 ensayos y p = 0.1: la cobertura exacta es 81 % y la simulación da 79.8 %; la curva exacta muestra cómo oscila con p.]{componente="IntervalCoverage"}
```yaml
modo: proporcion
metodo: wald
n: 30
p: 0.1
```
:::

## Propiedades

- **Exactitud bajo supuestos:** los intervalos basados en pivotes exactos (t con datos normales, ji cuadrada para la varianza normal) tienen cobertura exacta.
- **Cobertura asintótica:** los intervalos basados en aproximaciones normales tienen cobertura que tiende al nivel nominal cuando $n$ crece.
- **Compromiso con el ancho:** más cobertura exige intervalos más anchos.
- **Discreción:** con datos discretos, garantizar cobertura mínima obliga a ser conservador en muchos valores.

:::figura[Intervalo t con datos normales y solo 5 observaciones: la cobertura es exactamente 95 % aun con muestras tan pequeñas (95.4 % en estas 500 muestras simuladas).]{componente="IntervalCoverage"}
```yaml
modo: media
metodo: t
n: 5
mu: 20
sigma: 5
poblacion: normal
```
:::

## Errores comunes

- **Confiar en el nivel nominal sin revisar supuestos.** El número 95 no garantiza nada si el método no corresponde a los datos.
- **Pensar que más confianza siempre es mejor.** Un intervalo al 99.9 % puede ser tan ancho que no informa.
- **Juzgar un método por un solo intervalo.** La cobertura es una propiedad de largo plazo; solo se aprecia con muchas repeticiones.

:::figura[Intervalo z con la desviación muestral y 5 datos: aunque se declara al 95 %, cubre bastante menos porque ignora la incertidumbre de s.]{componente="IntervalCoverage"}
```yaml
modo: media
metodo: z-con-s
n: 5
mu: 20
sigma: 5
```
:::

## Conexiones

La cobertura define el [[intervalo-de-confianza]] y su [[interpretacion-correcta-de-un-intervalo-de-confianza]]. Explica por qué en los [[intervalos-para-una-proporcion]] se prefieren Wilson o Clopper-Pearson a Wald, y por qué el [[intervalo-de-confianza-para-la-media-z-y-t]] usa la $t$ con muestras pequeñas. El [[teorema-central-del-limite]] justifica la cobertura aproximada con muestras grandes.

## Formulario

:::formula[Probabilidad de cobertura]
$$
C(\theta) = P_\theta\big(L(\mathbf{X}) \le \theta \le U(\mathbf{X})\big)
$$

- $C(\theta)$: probabilidad de cobertura; $\theta$: parámetro; $P_\theta$: probabilidad cuando el parámetro vale $\theta$; $\mathbf{X}$: muestra aleatoria; $L$, $U$: extremos del intervalo.
:::

:::formula[Nivel de confianza]
$$
\inf_\theta C(\theta)
$$

- $C(\theta)$: cobertura; $\theta$: parámetro; el ínfimo es el mínimo de la cobertura sobre todos los valores posibles del parámetro.
:::

:::formula[Cobertura exacta de un intervalo binomial]
$$
C(p) = \sum_{x=0}^{n}\mathbf{1}\{L(x) \le p \le U(x)\}\binom{n}{x}p^x(1 - p)^{n - x}
$$

- $C(p)$: cobertura en $p$; $p$: probabilidad de éxito verdadera; $x$: número de éxitos; $n$: ensayos; $L(x)$, $U(x)$: extremos del intervalo cuando se observan $x$ éxitos; $\mathbf{1}\{\cdot\}$: indicadora.
:::
