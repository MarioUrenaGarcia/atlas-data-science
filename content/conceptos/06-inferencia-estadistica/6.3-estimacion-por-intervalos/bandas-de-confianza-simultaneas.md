---
id: bandas-de-confianza-simultaneas
titulo: Bandas de confianza simultáneas
titulo_en: Simultaneous confidence bands
alias:
  - banda de Dvoretzky-Kiefer-Wolfowitz
  - banda DKW
  - banda de Kolmogorov
modulo: 6
submodulo: '6.3'
orden: 13
nivel: avanzado
prerrequisitos:
  - regiones-de-confianza-multivariadas
  - funcion-de-distribucion-empirica
etiquetas:
  - inferencia
  - bandas
  - confianza simultánea
  - distribución empírica
resumen: >
  Una banda simultánea contiene a toda una función desconocida, en todos sus puntos a la vez, con el nivel de
  confianza indicado. Es más ancha que la banda formada por intervalos puntuales, que falla con frecuencia.
formula: 'P\Big(\sup_x \big|\hat{F}_n(x) - F(x)\big| \le \varepsilon\Big) \ge 1 - \alpha,\qquad \varepsilon = \sqrt{\frac{\log(2/\alpha)}{2n}}'
visualizacion:
  componente: IntervalCoverage
  parametros:
    modo: banda
    n: 100
referencias:
  - clave: wasserman
  - clave: durrett
publicado: true
---

## Intuición

Con una muestra se puede dibujar la función de distribución empírica y, alrededor, un intervalo de confianza en cada punto $x$. Cada intervalo acierta el 95 % de las veces, pero la curva verdadera tiene infinitos puntos, y basta que se salga en uno para que la "banda" falle. Con intervalos puntuales, la probabilidad de que toda la curva quede dentro es mucho menor que 95 %.

Una **banda simultánea** se construye para que la curva completa quede dentro con la probabilidad indicada. Es el equivalente, para funciones, de pasar de dos intervalos separados a una región de confianza conjunta. Para la función de distribución, la desigualdad de Dvoretzky, Kiefer y Wolfowitz da una banda de ancho constante y fórmula sencilla.

## Definición

:::definicion[Banda de confianza simultánea]
Un par de funciones aleatorias $L(x) \le U(x)$ forma una **banda de confianza simultánea** al nivel $1 - \alpha$ para $F$ si
$$
P\big(L(x) \le F(x) \le U(x)\ \text{para todo } x\big) \ge 1 - \alpha.
$$
:::

Por la desigualdad de Dvoretzky-Kiefer-Wolfowitz, $P\big(\sup_x |\hat{F}_n(x) - F(x)| > \varepsilon\big) \le 2e^{-2n\varepsilon^2}$, de modo que
$$
\hat{F}_n(x) \pm \varepsilon,\qquad \varepsilon = \sqrt{\frac{\log(2/\alpha)}{2n}},
$$
recortada a $[0, 1]$, es una banda simultánea al nivel $1 - \alpha$ para cualquier distribución continua o no.

:::nota[Qué significa cada símbolo]
- $F$: función de distribución verdadera; $\hat{F}_n$: función de distribución empírica con $n$ datos.
- $L$, $U$: bordes inferior y superior de la banda.
- $\sup_x$: máximo sobre todos los valores de $x$.
- $\varepsilon$: semiancho de la banda; $1 - \alpha$: nivel de confianza; $\log$: logaritmo natural.
:::

## Cómo usar la visualización

Cada muestra de 100 datos normales da una función de distribución empírica (escalones) con dos bandas: la simultánea de Dvoretzky-Kiefer-Wolfowitz y la puntual, formada por intervalos de Wilson para la proporción $F(x)$ en cada punto. La curva verdadera es la línea discontinua. Las lecturas cuentan en qué fracción de las muestras la curva completa quedó dentro de cada banda.

Experimentos sugeridos:

1. Reproducir: la banda simultánea contiene la curva completa al menos el 95 % de las veces; la puntual, muchas menos.
2. Observar dónde se sale la curva de la banda puntual: suele ser en las colas, donde la banda puntual es muy estrecha.
3. Subir $n$ a 500: ambas bandas se estrechan, pero la cobertura de la banda puntual baja todavía más, porque hay más puntos donde puede fallar; la diferencia con la simultánea crece.

## Ejemplo

Banda al 95 % con $n = 50$ datos.

1. $\varepsilon = \sqrt{\log(40)/100} = \sqrt{0.0369} = 0.192$.
2. La banda es $\hat{F}_{50}(x) \pm 0.192$ en todo $x$, recortada a $[0, 1]$.
3. El intervalo puntual de Wilson en un punto donde $\hat{F} = 0.5$ tiene semiancho 0.134, más estrecho; en las colas es aún más angosto.
4. Con $n = 200$, $\varepsilon$ baja a $0.096$: se reduce como $1/\sqrt{n}$.

:::figura[Cincuenta datos normales: la banda simultánea tiene semiancho 0.192 en todos los puntos.]{componente="IntervalCoverage"}
```yaml
modo: banda
n: 50
```
:::

## Propiedades

- **Válida para cualquier distribución**, sin supuestos paramétricos.
- **Ancho constante** en $x$, a diferencia de las bandas puntuales, que se estrechan en las colas.
- **Conservadora:** la cobertura real suele superar $1 - \alpha$; la banda exacta de Kolmogorov es algo más estrecha.
- **Otras bandas simultáneas:** en regresión, la banda de Working-Hotelling cubre la recta completa; en general, se pueden construir con Bonferroni o con remuestreo.

:::figura[Quinientos datos: las dos bandas son angostas, pero solo la simultánea garantiza contener toda la curva.]{componente="IntervalCoverage"}
```yaml
modo: banda
n: 500
```
:::

## Errores comunes

- **Leer una banda puntual como simultánea.** Que la curva quede dentro en cada punto por separado con 95 % no implica que quede dentro en todos a la vez.
- **Concluir que una forma particular de $F$ es compatible con los datos solo porque cruza la banda puntual.** La afirmación sobre toda la curva requiere la banda simultánea.
- **Olvidar recortar a $[0, 1]$.** La función de distribución no puede salir de ese rango.

:::figura[Veinte datos con nivel 0.80: la banda puntual falla con mucha frecuencia y la simultánea sigue cumpliendo su nivel.]{componente="IntervalCoverage"}
```yaml
modo: banda
n: 20
nivel: 0.8
```
:::

## Conexiones

Las bandas simultáneas extienden las [[regiones-de-confianza-multivariadas]] a funciones completas. Se aplican a la [[funcion-de-distribucion-empirica]], cuya convergencia uniforme describe el [[teorema-de-glivenko-cantelli]].

## Formulario

:::formula[Banda simultánea]
$$
P\big(L(x) \le F(x) \le U(x)\ \forall x\big) \ge 1 - \alpha
$$

- $L$, $U$: bordes; $F$: función de distribución verdadera; $x$: cualquier punto; $1 - \alpha$: nivel de confianza simultáneo.
:::

:::formula[Desigualdad DKW]
$$
P\Big(\sup_x \big|\hat{F}_n(x) - F(x)\big| > \varepsilon\Big) \le 2e^{-2n\varepsilon^2}
$$

- $F$: función de distribución verdadera; $\hat{F}_n$: distribución empírica; $n$: tamaño; $\varepsilon$: tolerancia.
:::

:::formula[Semiancho de la banda DKW]
$$
\varepsilon = \sqrt{\frac{\log(2/\alpha)}{2n}}
$$

- $\varepsilon$: semiancho; $\alpha$: probabilidad de que la curva salga de la banda; $n$: tamaño.
:::

:::formula[Banda puntual de Wilson]
$$
\frac{\hat{F}_n(x) + \frac{z^2}{2n} \pm z\sqrt{\frac{\hat{F}_n(x)(1 - \hat{F}_n(x))}{n} + \frac{z^2}{4n^2}}}{1 + \frac{z^2}{n}}
$$

- $\hat{F}_n(x)$: distribución empírica en $x$; $n$: tamaño; $z$: cuantil normal $z_{1-\alpha/2}$; $\alpha$: probabilidad de error en cada punto; válida en cada $x$ por separado, no para toda la curva.
:::
