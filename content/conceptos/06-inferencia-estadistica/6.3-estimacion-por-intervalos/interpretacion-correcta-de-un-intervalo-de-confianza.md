---
id: interpretacion-correcta-de-un-intervalo-de-confianza
titulo: Interpretación correcta de un intervalo de confianza
titulo_en: Correct interpretation of a confidence interval
alias:
  - interpretación frecuentista del intervalo de confianza
  - qué significa el 95 por ciento
modulo: 6
submodulo: '6.3'
orden: 2
nivel: basico
prerrequisitos:
  - intervalo-de-confianza
etiquetas:
  - inferencia
  - intervalos
  - interpretación
  - errores frecuentes
resumen: >
  El nivel de confianza es una propiedad del procedimiento: la proporción de intervalos que contienen al
  parámetro a lo largo de muestras repetidas. No es la probabilidad de que un intervalo ya calculado lo contenga.
formula: '\text{antes de muestrear: } P\big(L \le \theta \le U\big) = 0.95;\quad \text{después: } \theta \in [\ell, u]\ \text{o}\ \theta \notin [\ell, u]'
visualizacion:
  componente: IntervalCoverage
  parametros:
    modo: media
    metodo: t
    n: 20
    mu: 100
    sigma: 15
    nivel: 0.9
referencias:
  - clave: wasserman
  - clave: casella-berger
    capitulo: '9'
publicado: true
---

## Intuición

Una máquina lanza aros hacia una estaca fija y está calibrada para atinarle el 90 % de las veces. Antes de un lanzamiento, la probabilidad de acertar es 0.9. Después de lanzar, el aro quedó donde quedó: rodea la estaca o no la rodea, aunque no se pueda ver cuál de las dos cosas pasó. El intervalo de confianza es el aro, el parámetro es la estaca y el nivel de confianza es la calibración de la máquina.

En la estadística frecuentista el parámetro es fijo y lo aleatorio es el intervalo. Por eso el "95 %" habla del método: si se repitiera el estudio muchas veces, el 95 % de los intervalos contendrían el valor verdadero. Decir que un intervalo concreto tiene 95 % de probabilidad de contenerlo es una afirmación sobre el parámetro como si fuera aleatorio, que corresponde a un intervalo bayesiano, no a uno de confianza.

## Definición

:::definicion[Interpretación frecuentista]
Si $[L(\mathbf{X}),\ U(\mathbf{X})]$ es un intervalo de confianza al nivel $1 - \alpha$, entonces, **antes de observar los datos**,
$$
P_\theta\big(L(\mathbf{X}) \le \theta \le U(\mathbf{X})\big) = 1 - \alpha.
$$
Una vez observados, $[\ell,\ u] = [L(\mathbf{x}),\ U(\mathbf{x})]$ es un par de números fijos y $\theta$ es fijo: la afirmación "$\theta \in [\ell, u]$" es verdadera o falsa, sin probabilidad intermedia.
:::

Interpretaciones correctas: "el método produce intervalos que contienen a $\theta$ en el 95 % de las muestras"; "los valores del intervalo son los compatibles con los datos según una prueba al nivel 5 %". Incorrecta: "hay 95 % de probabilidad de que $\theta$ esté entre $\ell$ y $u$".

:::nota[Qué significa cada símbolo]
- $L(\mathbf{X})$, $U(\mathbf{X})$: extremos aleatorios, antes de observar la muestra $\mathbf{X}$.
- $\ell$, $u$: extremos observados con los datos $\mathbf{x}$.
- $\theta$: parámetro fijo y desconocido; $1 - \alpha$: nivel de confianza.
:::

## Cómo usar la visualización

Muestras de 20 datos de una normal con media 100: cada renglón es un intervalo al 90 %. El valor verdadero es la línea fija; lo que cambia de renglón en renglón es el intervalo.

Experimentos sugeridos:

1. Observar renglones sueltos: cada intervalo cubre o no cubre; ninguno "cubre con 90 % de probabilidad".
2. Reproducir hasta 500 muestras: la proporción de aciertos se acerca a 0.90, que es lo único que el nivel garantiza.
3. Cambiar la semilla: la secuencia de aciertos y fallos cambia, pero la proporción de largo plazo no.

## Ejemplo

Consumo mensual de electricidad en 25 viviendas: $\bar{x} = 310$ kWh y $s = 40$ kWh.

1. Intervalo al 95 %: $310 \pm 2.064 \times 40/5 = 310 \pm 16.5$, es decir, $(293.5,\ 326.5)$ kWh.
2. Correcto: "el procedimiento usado acierta en el 95 % de las muestras; estos datos dan $(293.5,\ 326.5)$".
3. Correcto: "las medias entre 293.5 y 326.5 son compatibles con los datos a un nivel de significancia del 5 %".
4. Incorrecto: "el consumo medio está entre 293.5 y 326.5 con probabilidad 0.95".
5. Incorrecto: "el 95 % de las viviendas consume entre 293.5 y 326.5 kWh".

:::figura[Muestras de 25 viviendas simuladas con consumo medio 310 y desviación 40: cada intervalo acierta o falla.]{componente="IntervalCoverage"}
```yaml
modo: media
metodo: t
n: 25
mu: 310
sigma: 40
```
:::

## Propiedades

- **Antes y después:** la probabilidad $1 - \alpha$ es previa a los datos; tras observarlos ya no hay probabilidad frecuentista.
- **Dualidad con pruebas:** el intervalo reúne los valores $\theta_0$ que una prueba al nivel $\alpha$ no rechazaría.
- **Intervalos creíbles:** con un enfoque bayesiano sí se puede decir $P(\theta \in [\ell, u] \mid \mathbf{x}) = 0.95$, pero el intervalo y su justificación son otros.

:::figura[Al 99 % casi todos los intervalos aciertan, pero cada uno sigue siendo un acierto o un fallo, nunca un 99 % de acierto.]{componente="IntervalCoverage"}
```yaml
modo: media
metodo: t
n: 25
mu: 310
sigma: 40
nivel: 0.99
```
:::

## Errores comunes

- **Asignar probabilidad al parámetro.** En el marco frecuentista $\theta$ es fijo.
- **Confundirlo con un rango para las observaciones.** El intervalo para la media es mucho más estrecho que el rango donde caen los datos individuales.
- **Creer que una réplica del estudio caerá dentro del intervalo con 95 % de probabilidad.** La media de una nueva muestra cae dentro con una probabilidad menor, cercana a 83 % para dos muestras del mismo tamaño.

:::figura[Intervalos de predicción para una vivienda nueva: son mucho más anchos que los de la media, porque deben cubrir valores individuales.]{componente="IntervalCoverage"}
```yaml
modo: prediccion
tipo: prediccion
n: 25
mu: 310
sigma: 40
```
:::

## Conexiones

Precisa el significado del [[intervalo-de-confianza]] y del [[nivel-de-confianza-y-cobertura]]. Contrasta con el [[intervalo-de-prediccion]], que se refiere a observaciones futuras, y con los [[intervalos-basados-en-verosimilitud]].

## Formulario

:::formula[Probabilidad antes de muestrear]
$$
P_\theta\big(L(\mathbf{X}) \le \theta \le U(\mathbf{X})\big) = 1 - \alpha
$$

- $L$, $U$: extremos aleatorios; $\theta$: parámetro fijo.
:::

:::formula[Ejemplo de consumo]
$$
\bar{x} \pm t_{24,\,0.975}\,\frac{s}{\sqrt{25}} = 310 \pm 2.064 \times \frac{40}{5}
$$

- $\bar{x}$: media de las 25 viviendas; $s$: desviación; $t_{24,\,0.975}$: cuantil de Student.
:::
