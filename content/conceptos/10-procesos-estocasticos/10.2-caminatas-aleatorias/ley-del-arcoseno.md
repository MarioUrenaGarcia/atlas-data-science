---
id: ley-del-arcoseno
titulo: Ley del arcoseno
titulo_en: Arcsine law
alias:
  - ley del arcoseno de Lévy
  - distribución del arcoseno
  - tiempo de liderazgo
modulo: 10
submodulo: '10.2'
orden: 5
nivel: avanzado
prerrequisitos:
  - principio-de-reflexion
  - recurrencia-y-transitoriedad
etiquetas:
  - caminatas aleatorias
  - distribución del arcoseno
  - rachas
  - contraintuición
resumen: >
  En un juego justo, la fracción del tiempo en que un jugador va adelante y el instante del último
  empate tienden a la distribución del arcoseno, con densidad en forma de U: los extremos son lo más probable.
formula: 'P\Big(\tfrac{T_{2n}}{2n} \le x\Big) \to \tfrac{2}{\pi}\arcsin\sqrt{x}, \qquad P(T_{2n} = 2k) = u_{2k}\,u_{2n-2k}'
visualizacion:
  componente: RandomWalkLab
  parametros:
    modo: arcoseno
    pasos: 100
    caminatas: 1500
    estadistico: tiempo-positivo
referencias:
  - clave: durrett
  - clave: blitzstein-hwang
publicado: true
---

## Intuición

Dos amigos juegan volados con una moneda equilibrada durante toda una tarde, apuntando quién va adelante en el marcador acumulado. La intuición dice que, siendo el juego justo, cada uno debería ir adelante cerca de la mitad del tiempo. La realidad es casi la contraria: lo más probable es que uno de los dos vaya adelante casi toda la tarde.

La ley del arcoseno precisa esta sorpresa. La fracción del tiempo que un jugador pasa adelante no se concentra en 1/2; su distribución tiene forma de U, con mucha probabilidad cerca de 0 y de 1 y poca cerca de la mitad. Lo mismo ocurre con el momento del último empate: es muy probable que haya ocurrido muy al principio o muy al final.

La explicación está en la recurrencia lenta de la caminata simétrica. Una vez que un jugador toma ventaja, regresar al empate tarda un tiempo con cola muy pesada, a menudo comparable con todo el juego. Las rachas largas no son señal de habilidad ni de que la moneda esté cargada: son lo típico en un juego justo.

## Definición

:::teorema[Ley del arcoseno discreta]
Sea $S_k$ la caminata simple simétrica, $u_{2k} = P(S_{2k} = 0) = \binom{2k}{k}4^{-k}$, y para una caminata de $2n$ pasos sean $T_{2n}$ el número de pasos en que la caminata está arriba de 0 (un paso cuenta si el segmento de $S_{k-1}$ a $S_k$ está sobre el eje) y $L_{2n}$ el instante de la última visita a 0. Entonces, para $k = 0, 1, \dots, n$,
$$
P(T_{2n} = 2k) = P(L_{2n} = 2k) = u_{2k}\,u_{2n - 2k}.
$$
:::

:::teorema[Ley del arcoseno límite]
Para $0 \le x \le 1$,
$$
\lim_{n \to \infty} P\!\left(\frac{T_{2n}}{2n} \le x\right) = \lim_{n \to \infty} P\!\left(\frac{L_{2n}}{2n} \le x\right) = \frac{2}{\pi}\arcsin\sqrt{x},
$$
la distribución del arcoseno, con densidad $f(x) = \dfrac{1}{\pi\sqrt{x(1-x)}}$ en $(0, 1)$.
:::

:::nota[Qué significa cada símbolo]
- $S_k$: caminata simétrica que parte de 0.
- $2n$: número total de pasos.
- $T_{2n}$: número de pasos en que la caminata está arriba de 0, el tiempo de liderazgo.
- $L_{2n}$: instante de la última visita a 0, el último empate.
- $u_{2k}$: probabilidad de estar en 0 después de $2k$ pasos.
- $x$: fracción del tiempo total.
- $\arcsin$: función inversa del seno.
- $f(x)$: densidad del arcoseno, infinita en los extremos.
:::

## Cómo usar la visualización

Se generan caminatas de $2n$ pasos una tras otra. Arriba aparece la caminata actual con sus tramos arriba de 0 sombreados (o, con el otro estadístico, el intervalo hasta su último cero). Abajo, el histograma de la fracción del tiempo arriba de 0 de todas las caminatas generadas, con la probabilidad exacta $u_{2k}u_{2n-2k}$ marcada en cada barra. El panel compara las fracciones en los extremos y en el centro con la ley del arcoseno.

El selector cambia entre el tiempo arriba de 0 y el instante del último cero; los controles fijan los pasos y el número de caminatas.

Experimentos sugeridos:

- Observa que las barras de los extremos son las más altas y las del centro las más bajas.
- Cambia al estadístico del último cero y observa que el histograma conserva la misma forma de U.
- Sube los pasos a 1000 y observa que la fracción en los extremos se acerca a 0.41.

## Ejemplo

Dos equipos igual de buenos juegan una liga de $2n = 20$ partidos entre sí. Sea $T_{20}$ el número de partidos tras los cuales el equipo A va adelante en la serie.

1. $u_{20} = \binom{20}{10}/2^{20} = 184756/1048576 = 0.1762$.
2. Probabilidad de que A nunca vaya adelante: $P(T_{20} = 0) = u_0\,u_{20} = 0.1762$. Por simetría, la de que vaya adelante siempre también es 0.1762.
3. Probabilidad de que vaya adelante exactamente la mitad: $P(T_{20} = 10) = u_{10}^2 = (252/1024)^2 = 0.0606$.
4. Probabilidad de que alguno de los dos vaya adelante al menos 18 de 20 partidos: $2(u_0 u_{20} + u_2 u_{18}) = 2(0.1762 + 0.5 \cdot 0.1855) = 0.538$.
5. En el límite, $P(T/2n \le 0.1 \text{ o } \ge 0.9) = 2 \cdot \tfrac{2}{\pi}\arcsin\sqrt{0.1} = 0.41$.

:::figura[El ejemplo de la liga: 3000 series de 20 partidos. Las barras extremas valen 0.176 y la central 0.061.]{componente="RandomWalkLab"}
```yaml
modo: arcoseno
pasos: 20
caminatas: 3000
estadistico: tiempo-positivo
```
:::

## Propiedades

- **Igualdad en distribución.** $T_{2n}$ y $L_{2n}$ tienen la misma ley exacta, $u_{2k}u_{2n-2k}$.
- **Simetría.** La ley es simétrica alrededor de $n$: $P(T_{2n} = 2k) = P(T_{2n} = 2n - 2k)$.
- **Forma de U.** Los valores más probables son los extremos 0 y $2n$; los menos probables son los del centro.
- **Media 1/2.** Aunque los extremos dominan, $\mathbb{E}[T_{2n}/2n] = 1/2$ por simetría.
- **Versión browniana.** Para el movimiento browniano en $[0, 1]$, el tiempo pasado arriba de 0, el instante del último cero y el instante del máximo tienen la distribución del arcoseno.

:::figura[Propiedad de igualdad en distribución: el instante del último cero tiene el mismo histograma en U que el tiempo arriba de 0.]{componente="RandomWalkLab"}
```yaml
modo: arcoseno
pasos: 60
caminatas: 2000
estadistico: ultimo-cero
```
:::

:::figura[Propiedad límite: con 600 pasos el histograma se acerca a la densidad del arcoseno y la fracción en los extremos a 0.41.]{componente="RandomWalkLab"}
```yaml
modo: arcoseno
pasos: 600
caminatas: 2000
estadistico: tiempo-positivo
```
:::

## Errores comunes

- **Esperar que cada jugador vaya adelante la mitad del tiempo.** La mitad es el valor esperado, pero el menos probable.
- **Interpretar una racha larga como evidencia de ventaja.** En un juego justo largo, que alguno de los dos jugadores vaya adelante más de 90 % del tiempo ocurre en cerca de 41 % de los juegos; para un jugador fijo, en cerca de 20 %.
- **Confundir el tiempo arriba de 0 con la posición final.** Una caminata puede terminar cerca de 0 habiendo estado arriba casi todo el tiempo.

:::figura[Error común: esperar liderazgos repartidos. Con 100 pasos, solo 14 % de las caminatas pasa entre 40 % y 60 % del tiempo arriba de 0.]{componente="RandomWalkLab"}
```yaml
modo: arcoseno
pasos: 100
caminatas: 3000
estadistico: tiempo-positivo
```
:::

## Conexiones

Se demuestra con el [[principio-de-reflexion]] y las probabilidades de regreso $u_{2k}$ que aparecen en [[recurrencia-y-transitoriedad]]. La [[falacia-del-jugador]] es la intuición equivocada que esta ley corrige, y la [[distribucion-beta]] con parámetros $\tfrac12$ y $\tfrac12$ es exactamente la distribución del arcoseno. El paso al límite se justifica con el [[teorema-de-donsker]].

## Formulario

:::formula[Ley discreta]
$$
P(T_{2n} = 2k) = P(L_{2n} = 2k) = u_{2k}\,u_{2n-2k}
$$

- $T_{2n}$: número de pasos arriba de 0 en una caminata de $2n$ pasos.
- $L_{2n}$: instante de la última visita a 0.
- $k$: entero entre 0 y $n$.
- $u_{2k} = \binom{2k}{k}4^{-k}$: probabilidad de estar en 0 tras $2k$ pasos.
:::

:::formula[Ley límite]
$$
P\!\left(\frac{T_{2n}}{2n} \le x\right) \to \frac{2}{\pi}\arcsin\sqrt{x}
$$

- $T_{2n}/2n$: fracción del tiempo arriba de 0.
- $x \in [0, 1]$: fracción del tiempo.
- $\arcsin$: función inversa del seno; $\pi$: la constante 3.1416.
:::

:::formula[Densidad del arcoseno]
$$
f(x) = \frac{1}{\pi\sqrt{x(1 - x)}}, \qquad 0 < x < 1
$$

- $f(x)$: densidad del arcoseno, la Beta con parámetros $\tfrac12$ y $\tfrac12$.
- $x$: fracción del tiempo.
- $\pi$: la constante 3.1416.
:::

:::formula[Probabilidad de los extremos]
$$
P\!\left(\frac{T_{2n}}{2n} \le \varepsilon \ \text{o}\ \frac{T_{2n}}{2n} \ge 1 - \varepsilon\right) \approx \frac{4}{\pi}\arcsin\sqrt{\varepsilon}
$$

- $T_{2n}/2n$: fracción del tiempo arriba de 0.
- $\varepsilon$: tolerancia, por ejemplo 0.1.
- $\arcsin$: función inversa del seno; $\pi$: la constante 3.1416.
:::
