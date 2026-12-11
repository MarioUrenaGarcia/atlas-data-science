---
id: clases-de-comunicacion
titulo: Clases de comunicación
titulo_en: Communicating classes
alias:
  - estados comunicantes
  - clases cerradas
  - descomposición en clases
modulo: 10
submodulo: '10.3'
orden: 6
nivel: intermedio
prerrequisitos:
  - diagrama-de-estados
  - relaciones-y-relaciones-de-equivalencia
etiquetas:
  - cadenas de Markov
  - accesibilidad
  - relación de equivalencia
  - estructura de la cadena
resumen: >
  Dos estados se comunican si cada uno es accesible desde el otro. Esa relación de equivalencia
  parte los estados en clases; una clase es cerrada si la cadena no puede salir de ella.
formula: 'i \leftrightarrow j \iff p_{ij}^{(m)} > 0 \text{ y } p_{ji}^{(n)} > 0 \text{ para algunos } m, n \ge 0'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: clases
    estados:
      - Registro
      - Explora
      - Suscrito
      - Pausa
      - Invitado
    matriz:
      - [0.5, 0.5, 0, 0, 0]
      - [0.3, 0.3, 0.4, 0, 0]
      - [0, 0, 0.6, 0.4, 0]
      - [0, 0, 0.5, 0.5, 0]
      - [0.2, 0, 0, 0.3, 0.5]
referencias:
  - clave: norris
  - clave: karlin-taylor
publicado: true
---

## Intuición

Los usuarios de una aplicación de música pasan por etapas: se registran, exploran el catálogo, se suscriben, a veces pausan la suscripción y la reanudan. Un usuario que explora puede volver a la etapa de registro y viceversa; uno suscrito puede pausar y volver a suscribirse. Pero, en este modelo, quien ya se suscribió nunca vuelve a la etapa de exploración gratuita.

Estas observaciones agrupan las etapas en bloques. Registro y Explora forman un bloque: desde cada una se llega a la otra. Suscrito y Pausa forman otro. Entre bloques el paso es en un solo sentido. Cada bloque es una clase de comunicación: un conjunto de estados que se pueden alcanzar mutuamente.

Las clases revelan el destino de la cadena. Una clase de la que no salen flechas es cerrada: una vez dentro, la cadena se queda para siempre, como el bloque de usuarios suscritos. Una clase con flechas de salida es abierta: la cadena acaba por abandonarla y no regresa. Saber qué clases son cerradas dice dónde se concentrará la probabilidad a largo plazo.

## Definición

:::definicion[Comunicación y clases]
El estado $j$ es **accesible** desde $i$, $i \to j$, si $p_{ij}^{(m)} > 0$ para algún $m \ge 0$. Los estados $i$ y $j$ se **comunican**, $i \leftrightarrow j$, si además $j \to i$, es decir, si $p_{ji}^{(n)} > 0$ para algún $n \ge 0$.
:::

La relación $\leftrightarrow$ es reflexiva ($p_{ii}^{(0)} = 1$), simétrica y transitiva (por Chapman-Kolmogorov), así que es una relación de equivalencia; sus clases de equivalencia se llaman **clases de comunicación** y forman una partición del espacio de estados.

Una clase $C$ es **cerrada** si $p_{ij} = 0$ para todo $i \in C$ y $j \notin C$, es decir, si ninguna flecha sale de ella. En una cadena finita toda clase cerrada es recurrente y toda clase abierta es transitoria.

:::nota[Qué significa cada símbolo]
- $i \to j$: $j$ es accesible desde $i$.
- $i \leftrightarrow j$: $i$ y $j$ se comunican.
- $p_{ij}^{(n)}$: probabilidad de ir de $i$ a $j$ en $n$ pasos.
- $m$, $n$: números de pasos de ida y de regreso.
- $C$: una clase de comunicación.
- $p_{ij}$: probabilidad de transición en un paso.
:::

## Cómo usar la visualización

Las clases se encuentran una por una. Desde un estado representante se marcan primero los estados accesibles, luego los que pueden regresar a él; la intersección es su clase, que se colorea. Las flechas punteadas unen clases distintas. Debajo del diagrama se listan las clases con su tipo: cerrada y recurrente, o abierta y transitoria. La fórmula muestra la clase encontrada en cada etapa.

Experimentos sugeridos:

- Observa que Invitado queda solo en su clase: sale hacia Registro y Pausa, pero nadie regresa a él.
- Verifica que de la clase de Suscrito y Pausa no sale ninguna flecha punteada: es la única clase cerrada.

## Ejemplo

Con las cinco etapas de la aplicación (Registro, Explora, Suscrito, Pausa, Invitado):

1. Desde Registro se accede a Explora ($p = 0.5$), a Suscrito (por Explora) y a Pausa (por Suscrito).
2. A Registro regresan Explora ($p = 0.3$) e Invitado, pero no Suscrito ni Pausa. Por lo tanto la clase de Registro es $\{\text{Registro}, \text{Explora}\}$.
3. Desde Suscrito se accede solo a Pausa y a Suscrito, y desde Pausa a Suscrito: la clase es $\{\text{Suscrito}, \text{Pausa}\}$, cerrada.
4. Invitado no recibe flechas de ningún otro estado: su clase es $\{\text{Invitado}\}$, abierta.
5. La partición es $\{\text{Registro}, \text{Explora}\}$, $\{\text{Suscrito}, \text{Pausa}\}$, $\{\text{Invitado}\}$. A largo plazo todos los usuarios terminan en la clase cerrada.

:::figura[El ejemplo de la aplicación de música: tres clases, de las cuales solo Suscrito y Pausa forman una clase cerrada.]{componente="MarkovAnalysis"}
```yaml
modo: clases
estados:
  - Registro
  - Explora
  - Suscrito
  - Pausa
  - Invitado
matriz:
  - [0.5, 0.5, 0, 0, 0]
  - [0.3, 0.3, 0.4, 0, 0]
  - [0, 0, 0.6, 0.4, 0]
  - [0, 0, 0.5, 0.5, 0]
  - [0.2, 0, 0, 0.3, 0.5]
```
:::

## Propiedades

- **Partición.** Cada estado pertenece exactamente a una clase.
- **Propiedades de clase.** Recurrencia, transitoriedad y periodo son iguales para todos los estados de una misma clase.
- **Grafo de clases.** Al contraer cada clase a un punto queda un grafo dirigido sin ciclos; las clases cerradas son sus sumideros.
- **Al menos una clase cerrada.** Toda cadena finita tiene alguna clase cerrada.
- **Estado absorbente.** Un estado con $p_{ii} = 1$ es por sí solo una clase cerrada.

:::figura[Propiedad de las clases cerradas: en un expediente judicial con etapas Demanda, Audiencia y Apelación, y dos resoluciones absorbentes, cada resolución es una clase cerrada de un solo estado.]{componente="MarkovAnalysis"}
```yaml
modo: clases
estados:
  - Demanda
  - Audiencia
  - Apelación
  - Favorable
  - Desfavorable
matriz:
  - [0.3, 0.7, 0, 0, 0]
  - [0, 0.2, 0.3, 0.25, 0.25]
  - [0, 0.5, 0.1, 0.2, 0.2]
  - [0, 0, 0, 1, 0]
  - [0, 0, 0, 0, 1]
```
:::

:::figura[Propiedad de la partición: la cadena del clima tiene una sola clase que contiene a los tres estados.]{componente="MarkovAnalysis"}
```yaml
modo: clases
estados:
  - Sol
  - Nube
  - Lluvia
matriz:
  - [0.7, 0.2, 0.1]
  - [0.3, 0.4, 0.3]
  - [0.2, 0.3, 0.5]
```
:::

## Errores comunes

- **Confundir accesibilidad con comunicación.** Que $j$ sea accesible desde $i$ no basta; también hay que poder regresar.
- **Olvidar las clases de un solo estado.** Un estado al que no se regresa forma su propia clase, abierta, aunque tenga lazo.
- **Creer que una clase cerrada debe ser absorbente.** Una clase cerrada puede tener varios estados entre los que la cadena se mueve indefinidamente.

:::figura[Error común: clases de un solo estado. En un proceso de admisión, Solicitud tiene lazo pero nadie regresa a ella, así que es su propia clase abierta.]{componente="MarkovAnalysis"}
```yaml
modo: clases
estados:
  - Solicitud
  - Entrevista
  - Examen
  - Admitido
matriz:
  - [0.4, 0.6, 0, 0]
  - [0, 0.3, 0.7, 0]
  - [0, 0.5, 0.2, 0.3]
  - [0, 0, 0, 1]
```
:::

## Conexiones

La comunicación es una de las [[relaciones-y-relaciones-de-equivalencia]] y sus clases son [[particiones-de-un-conjunto]] del espacio de estados. Se lee en el [[diagrama-de-estados]] siguiendo flechas, y la transitividad se justifica con las [[ecuaciones-de-chapman-kolmogorov]]. Una cadena con una sola clase es irreducible.

## Formulario

:::formula[Accesibilidad]
$$
i \to j \iff p_{ij}^{(n)} > 0 \text{ para algún } n \ge 0
$$

- $i$, $j$: estados.
- $p_{ij}^{(n)}$: probabilidad de ir de $i$ a $j$ en $n$ pasos.
- $n$: número de pasos.
:::

:::formula[Comunicación]
$$
i \leftrightarrow j \iff i \to j \text{ y } j \to i
$$

- $i \leftrightarrow j$: los estados se comunican.
- $i \to j$: $j$ es accesible desde $i$.
:::

:::formula[Clase cerrada]
$$
p_{ij} = 0 \quad \text{para todo } i \in C,\ j \notin C
$$

- $C$: clase de comunicación.
- $p_{ij}$: probabilidad de transición en un paso.
- $\in$, $\notin$: pertenece, no pertenece.
:::

:::formula[Transitividad]
$$
p_{ik}^{(m+n)} \ge p_{ij}^{(m)}\,p_{jk}^{(n)}
$$

- $i$, $j$, $k$: estados.
- $m$, $n$: pasos de cada tramo.
- Si $i \to j$ y $j \to k$, entonces $i \to k$.
:::
