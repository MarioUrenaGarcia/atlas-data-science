---
id: intervalo-de-confianza
titulo: Intervalo de confianza
titulo_en: Confidence interval
alias:
  - IC
  - intervalo de confianza
  - estimación por intervalos
modulo: 6
submodulo: '6.3'
orden: 1
nivel: basico
prerrequisitos:
  - estadistico-pivote
etiquetas:
  - inferencia
  - intervalos
  - incertidumbre
  - estimación
resumen: >
  Es un rango de valores calculado con los datos mediante un procedimiento que, al repetirse con muchas
  muestras, contiene al parámetro verdadero en una proporción fija de las veces, el nivel de confianza.
formula: 'P_\theta\big(L(\mathbf{X}) \le \theta \le U(\mathbf{X})\big) = 1 - \alpha'
visualizacion:
  componente: IntervalCoverage
  parametros:
    modo: media
    metodo: t
    n: 10
    mu: 50
    sigma: 10
referencias:
  - clave: casella-berger
    capitulo: '9'
  - clave: wasserman
  - clave: degroot
publicado: true
---

## Intuición

Una estimación puntual, como "el tiempo medio de entrega es 33 minutos", no dice qué tan precisa es. Un **intervalo de confianza** añade esa información: "entre 29.7 y 36.3 minutos, con 95 % de confianza". El ancho comunica la incertidumbre; el nivel, qué tan confiable es el método que lo produjo.

La garantía es sobre el procedimiento, no sobre un intervalo en particular. Si cien analistas toman cada uno su propia muestra y calculan su intervalo al 95 %, cerca de 95 de esos intervalos contendrán el tiempo medio verdadero y cerca de 5 no. Cada analista no sabe si le tocó uno de los buenos; sabe que el método acierta 95 de cada 100 veces.

## Definición

:::definicion[Intervalo de confianza]
Un intervalo aleatorio $[L(\mathbf{X}),\ U(\mathbf{X})]$, construido con estadísticos de la muestra, es un **intervalo de confianza al nivel $1 - \alpha$** para $\theta$ si
$$
P_\theta\big(L(\mathbf{X}) \le \theta \le U(\mathbf{X})\big) \ge 1 - \alpha\quad \text{para todo } \theta.
$$
:::

La forma usual de construirlo es con un pivote: una cantidad $Q(\mathbf{X}, \theta)$ cuya distribución no depende de $\theta$. Si $P(a \le Q \le b) = 1 - \alpha$, despejar $\theta$ de $a \le Q \le b$ da el intervalo. Para la media de una normal con varianza desconocida, $Q = (\bar{X} - \mu)/(S/\sqrt{n})$ sigue una $t_{n-1}$ y resulta
$$
\bar{X} \pm t_{n-1,\,1-\alpha/2}\,\frac{S}{\sqrt{n}}.
$$

:::nota[Qué significa cada símbolo]
- $\theta$: parámetro; $L(\mathbf{X})$, $U(\mathbf{X})$: extremos inferior y superior, funciones de la muestra $\mathbf{X}$.
- $1 - \alpha$: nivel de confianza; $\alpha$: probabilidad de no cubrir.
- $Q$: pivote; $a$, $b$: cuantiles de su distribución.
- $\bar{X}$: media muestral; $S$: desviación estándar muestral; $n$: tamaño; $\mu$: media de la población.
- $t_{n-1,\,1-\alpha/2}$: cuantil $1 - \alpha/2$ de la $t$ con $n - 1$ grados de libertad.
:::

## Cómo usar la visualización

Cada renglón es un intervalo al 95 % calculado con una muestra nueva de 10 datos de una normal con media 50; el más reciente queda arriba. Los que contienen la media verdadera (línea discontinua) se dibujan en un color y los que no, en otro. Las lecturas acumulan la proporción de aciertos.

Experimentos sugeridos:

1. Reproducir varios cientos de muestras: la cobertura observada se estabiliza cerca de 95 %.
2. Bajar el nivel a 0.80: los intervalos se acortan y fallan con más frecuencia.
3. Subir $n$ a 100: los intervalos se vuelven mucho más cortos, pero la cobertura sigue cerca de 95 %.

## Ejemplo

Tiempos de entrega, en minutos, de 10 pedidos: 32, 28, 35, 30, 41, 27, 33, 38, 29 y 37.

1. Media: $\bar{x} = 330/10 = 33$.
2. Varianza: $s^2 = 196/9 = 21.78$, de modo que $s = 4.667$.
3. Cuantil: $t_{9,\,0.975} = 2.262$.
4. Semiancho: $2.262 \times 4.667/\sqrt{10} = 3.34$.
5. Intervalo al 95 %: $(29.66,\ 36.34)$ minutos.

:::figura[Muestras de 10 entregas simuladas de una normal con media 33 y desviación 5: intervalos al 95 % alrededor del valor verdadero.]{componente="IntervalCoverage"}
```yaml
modo: media
metodo: t
n: 10
mu: 33
sigma: 5
```
:::

## Propiedades

- **Ancho y nivel:** a mayor nivel de confianza, intervalo más ancho; con los datos del ejemplo, al 90 % es $(30.29,\ 35.71)$ y al 99 %, $(28.20,\ 37.80)$.
- **Ancho y tamaño de muestra:** el ancho decrece como $1/\sqrt{n}$.
- **Dualidad con las pruebas:** $\theta_0$ está en el intervalo al nivel $1 - \alpha$ si y solo si la prueba de $H_0: \theta = \theta_0$ no se rechaza al nivel $\alpha$.
- **Cobertura exacta o aproximada:** con un pivote exacto la cobertura es exacta; con aproximaciones normales, solo aproximada.

:::figura[Muestras de 40 entregas: los intervalos miden poco menos de la mitad que con 10 (3.20 frente a 6.92), con la misma cobertura.]{componente="IntervalCoverage"}
```yaml
modo: media
metodo: t
n: 40
mu: 33
sigma: 5
```
:::

## Errores comunes

- **Decir que hay 95 % de probabilidad de que $\mu$ esté en (29.66, 36.34).** Una vez calculado, el intervalo contiene o no a $\mu$; el 95 % describe al procedimiento.
- **Creer que el 95 % de los datos cae dentro del intervalo.** El intervalo es para la media, no para observaciones individuales; para eso está el intervalo de predicción.
- **Pensar que un intervalo más ancho es peor sin más.** Un intervalo estrecho con cobertura menor que la nominal es engañoso.

:::figura[Nivel 0.80: uno de cada cinco intervalos falla, lo que deja claro que cualquier intervalo concreto puede no contener la media.]{componente="IntervalCoverage"}
```yaml
modo: media
metodo: t
n: 10
mu: 33
sigma: 5
nivel: 0.8
```
:::

## Conexiones

El intervalo se construye con un [[estadistico-pivote]] y su ancho depende del [[error-estandar]]. La [[interpretacion-correcta-de-un-intervalo-de-confianza]] y el [[nivel-de-confianza-y-cobertura]] precisan su significado. Sus casos principales son el [[intervalo-de-confianza-para-la-media-z-y-t]] y los [[intervalos-para-una-proporcion]]; para observaciones nuevas se usa el [[intervalo-de-prediccion]].

## Formulario

:::formula[Definición]
$$
P_\theta\big(L(\mathbf{X}) \le \theta \le U(\mathbf{X})\big) \ge 1 - \alpha
$$

- $\mathbf{X}$: muestra aleatoria; $L(\mathbf{X})$, $U(\mathbf{X})$: extremos calculados con ella; $\theta$: parámetro; $P_\theta$: probabilidad cuando el parámetro vale $\theta$; $\alpha$: probabilidad de error; $1 - \alpha$: nivel de confianza.
:::

:::formula[Intervalo t para la media]
$$
\bar{X} \pm t_{n-1,\,1-\alpha/2}\,\frac{S}{\sqrt{n}}
$$

- $\bar{X}$: media muestral; $S$: desviación muestral; $n$: tamaño; $t_{n-1,\,1-\alpha/2}$: cuantil $1 - \alpha/2$ de la $t$ de Student con $n - 1$ grados de libertad.
:::
