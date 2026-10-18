---
id: modelo-de-wright-fisher
titulo: Modelo de Wright-Fisher
titulo_en: Wright-Fisher model
alias:
  - deriva genética
  - modelo de Wright-Fisher neutral
modulo: 10
submodulo: '10.3'
orden: 22
nivel: avanzado
prerrequisitos:
  - probabilidades-de-absorcion
etiquetas:
  - cadenas de Markov
  - genética de poblaciones
  - deriva genética
  - absorción
resumen: >
  Cada generación de N copias de un gen se forma muestreando con reemplazo de la anterior. La
  frecuencia de un alelo deriva al azar hasta fijarse o perderse; se fija con probabilidad igual a su frecuencia inicial.
formula: 'X_{n+1} \mid X_n = i \sim \text{Binomial}\Big(N, \frac{i}{N}\Big), \qquad P(\text{fijación} \mid X_0 = i) = \frac{i}{N}'
visualizacion:
  componente: WrightFisher
  parametros:
    copias: 40
    frecuencia: 0.3
    poblaciones: 60
referencias:
  - clave: karlin-taylor
  - clave: durrett
publicado: true
---

## Intuición

En una población pequeña de peces en un lago aislado, un gen tiene dos variantes, o alelos. Ninguna da ventaja. Aun así, la proporción de cada variante cambia de generación en generación, porque los padres que tienen descendencia son una muestra al azar de la población: por pura suerte, una variante puede dejar más copias que la otra.

Ese cambio aleatorio es la deriva genética, y el modelo de Wright-Fisher la describe en su forma más simple. Cada generación de $N$ copias del gen se forma eligiendo al azar, con reemplazo, $N$ copias de la generación anterior. La frecuencia del alelo hace una caminata aleatoria con pasos de tamaño variable que, tarde o temprano, toca uno de los extremos: la frecuencia 0, cuando el alelo se pierde, o la frecuencia 1, cuando se fija. De ahí ya no se mueve.

El resultado más elegante es que, sin selección, la probabilidad de que un alelo termine fijándose es igual a su frecuencia inicial. Y la diversidad genética de la población se pierde a un ritmo que depende del tamaño: en poblaciones pequeñas la deriva es rápida.

## Definición

:::definicion[Modelo de Wright-Fisher neutral]
Sea $X_n$ el número de copias del alelo A entre las $N$ copias del gen en la generación $n$. Dado $X_n = i$, la siguiente generación se obtiene con $N$ extracciones independientes, cada una del alelo A con probabilidad $i/N$:
$$
p_{ij} = \binom{N}{j}\left(\frac{i}{N}\right)^{j}\left(1 - \frac{i}{N}\right)^{N - j}.
$$
Los estados 0 (pérdida) y $N$ (fijación) son absorbentes.
:::

Como $\mathbb{E}[X_{n+1} \mid X_n] = X_n$, la frecuencia $X_n/N$ es una martingala, y de ahí
$$
P(\text{fijación} \mid X_0 = i) = \frac{i}{N}.
$$
La heterocigosidad esperada $H_n = \mathbb{E}\big[2\tfrac{X_n}{N}(1 - \tfrac{X_n}{N})\big]$ decae como $H_n = H_0\,(1 - 1/N)^n$.

:::nota[Qué significa cada símbolo]
- $X_n$: copias del alelo A en la generación $n$.
- $N$: número de copias del gen por generación.
- $i$, $j$: número de copias en generaciones consecutivas.
- $p_{ij}$: probabilidad de pasar de $i$ a $j$ copias.
- $\binom{N}{j}$: coeficiente binomial.
- $i/N$: frecuencia del alelo.
- $H_n$: heterocigosidad esperada, probabilidad de que dos copias tomadas al azar sean distintas.
- $H_0$: heterocigosidad inicial.
:::

## Cómo usar la visualización

Muchas poblaciones independientes empiezan con la misma frecuencia del alelo y evolucionan al mismo tiempo; cada línea es la frecuencia en una población. Las líneas punteadas marcan la fijación y la pérdida. Abajo, la heterocigosidad media observada se compara con $H_0(1 - 1/N)^n$. El panel cuenta las poblaciones que fijaron o perdieron el alelo y compara el tiempo medio de absorción con el exacto.

Los controles fijan $N$, la frecuencia inicial y el número de poblaciones.

Experimentos sugeridos:

- Observa que la fracción de poblaciones que fijan el alelo queda cerca de la frecuencia inicial, 0.3, con una variación de unos 6 puntos porcentuales por tratarse de solo 60 poblaciones.
- Duplica $N$ y observa que la heterocigosidad decae la mitad de rápido y la absorción tarda el doble.

## Ejemplo

En lagos aislados con $N = 40$ copias del gen, un alelo neutral empieza con frecuencia $0.3$ (12 copias).

1. Probabilidad de que el alelo se fije: $12/40 = 0.3$; de que se pierda, $0.7$.
2. Heterocigosidad inicial: $H_0 = 2 \cdot 0.3 \cdot 0.7 = 0.42$.
3. Tras 40 generaciones: $H_{40} = 0.42\,(1 - 1/40)^{40} = 0.42 \cdot 0.363 = 0.153$.
4. Tiempo esperado hasta que el alelo se fije o se pierda, calculado con la matriz fundamental: 47.2 generaciones. La aproximación de difusión $-2N[p\log p + (1-p)\log(1-p)]$ da 48.9.
5. En 100 lagos, cerca de 30 terminarán con todos los peces portando el alelo y cerca de 70 sin él.

:::figura[El ejemplo de los lagos: 100 poblaciones de 40 copias con frecuencia inicial 0.3; al final cerca de una de cada cuatro fija el alelo, dentro de la variación esperada alrededor de 30 %.]{componente="WrightFisher"}
```yaml
copias: 40
frecuencia: 0.3
poblaciones: 100
```
:::

## Propiedades

- **Martingala.** $\mathbb{E}[X_{n+1} \mid X_n] = X_n$: la deriva no tiene dirección preferida.
- **Fijación segura.** Con probabilidad 1 el alelo se fija o se pierde: los estados intermedios son transitorios.
- **Probabilidad de fijación.** $i/N$, por paro opcional aplicado a la martingala.
- **Pérdida de diversidad.** $H_n = H_0(1 - 1/N)^n \approx H_0 e^{-n/N}$.
- **Escala temporal.** El tiempo de absorción es proporcional a $N$; desde $p = \tfrac12$ es cercano a $2N\log 2 \approx 1.39N$ generaciones.

:::figura[Propiedad de escala temporal: con N = 100 copias y frecuencia inicial 0.5 la absorción tarda cerca de 137 generaciones.]{componente="WrightFisher"}
```yaml
copias: 100
frecuencia: 0.5
poblaciones: 60
generaciones: 400
```
:::

## Errores comunes

- **Pensar que un alelo neutral frecuente no puede perderse.** Con frecuencia inicial 0.7 se pierde 30 % de las veces.
- **Creer que la deriva es despreciable.** En poblaciones pequeñas elimina la diversidad en pocas decenas de generaciones.
- **Confundir la población con una sola trayectoria.** La probabilidad de fijación describe muchas poblaciones; cada una termina en 0 o en 1.

:::figura[Error común: en poblaciones pequeñas la deriva es rápida. Con N = 10 y frecuencia 0.5, las poblaciones fijan o pierden el alelo en 12.6 generaciones en promedio.]{componente="WrightFisher"}
```yaml
copias: 10
frecuencia: 0.5
poblaciones: 80
generaciones: 60
```
:::

## Conexiones

Es una cadena con dos [[estados-absorbentes]] cuyas [[probabilidades-de-absorcion]] y [[tiempo-esperado-hasta-la-absorcion]] se calculan con la [[matriz-fundamental]]. Cada transición es una [[distribucion-binomial]], y la propiedad de martingala se parece a la del [[problema-de-la-ruina-del-jugador]] en el juego justo.

## Formulario

:::formula[Transición binomial]
$$
p_{ij} = \binom{N}{j}\left(\frac{i}{N}\right)^{j}\left(1 - \frac{i}{N}\right)^{N - j}
$$

- $i$: copias del alelo en la generación actual.
- $j$: copias en la siguiente.
- $N$: copias del gen por generación.
- $\binom{N}{j}$: coeficiente binomial.
:::

:::formula[Martingala]
$$
\mathbb{E}[X_{n+1} \mid X_n] = X_n
$$

- $X_n$: copias del alelo en la generación $n$.
- $\mathbb{E}[\cdot \mid \cdot]$: esperanza condicional.
:::

:::formula[Probabilidad de fijación]
$$
P(\text{fijación} \mid X_0 = i) = \frac{i}{N}
$$

- $X_0$: copias iniciales.
- $i/N$: frecuencia inicial del alelo.
:::

:::formula[Heterocigosidad]
$$
H_n = H_0\left(1 - \frac{1}{N}\right)^n, \qquad H_0 = 2p_0(1 - p_0)
$$

- $H_n$: heterocigosidad esperada en la generación $n$.
- $p_0$: frecuencia inicial.
- $N$: copias por generación.
- $n$: número de generaciones.
:::

:::formula[Aproximación de difusión del tiempo de absorción]
$$
\mathbb{E}[T] \approx -2N\big[p\log p + (1 - p)\log(1 - p)\big]
$$

- $T$: generaciones hasta la fijación o la pérdida.
- $p$: frecuencia inicial.
- $\log$: logaritmo natural.
:::
